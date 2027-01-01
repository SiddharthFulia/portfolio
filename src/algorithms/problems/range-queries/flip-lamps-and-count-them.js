const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lampsIn = (a, b) => (a === b ? `lamp ${a}` : `lamps ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const lit = (n) => (n === 1 ? '1 is on' : `${n} are on`)
const LAMPS = { type: 'row', label: 'the lamps, 1 is on and 0 is off' }
const REAL = { type: 'row', label: 'the lamps as they shine now, not stored' }

export default {
  rank: 613,
  title: 'Flip lamps and count them',
  known: ['lazy propagation', 'segment tree', 'square root decomposition'],
  also: ['range flip range count', 'toggle a range and count ones', 'light switching'],
  level: 'medium',
  tags: ['segment tree', 'square root blocks', 'bit tricks', 'design'],
  topics: ['segment-trees'],
  about: 'Switch whole stretches of lamps and count those that are on. Two flips of the same stretch cancel each other.',

  task: [
    'Along a pier stands a row of lamps. `lamps[i]` is 1 if lamp `i` is on and 0 if it is off. An old control panel can only flip: every lamp of a stretch changes, those that were on go off and those that were off go on.',
    'Write a class `LampRow` that starts with the list `lamps`. `flip(first, last)` flips all lamps from `first` to `last`. `count(first, last)` returns how many lamps of this stretch are on at the moment. Both ends are included, and the first lamp is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'LampRow',
    takes: {
      lamps: { type: 'int[]', label: 'Lamps, 1 on and 0 off', min: 0, max: 1, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 49999, least: 1, upTo: 50000, most: 8 },
    },
    does: { flip: { takes: { first: 'int', last: 'int' } }, count: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ lamps, calls }) {
      for (const [verb, a, b] of calls) {
        if (a >= lamps.length || b >= lamps.length) return `Calls: the lamps go from 0 to ${lamps.length - 1}.`
        if (a > b) return `Calls: ${verb} ${a} ${b} ends before it begins.`
      }
      return undefined
    },
  },
  examples: [
    { in: { lamps: [1, 0, 1, 1, 0, 0, 1, 0], calls: [['flip', 0, 3], ['count', 1, 2], ['flip', 0, 7], ['count', 1, 5], ['flip', 2, 3], ['count', 0, 7]] }, out: [null, 1, null, 4, null, 4], why: 'The first flip gives 0 1 0 0 for lamps 0 to 3, so of lamps 1 and 2 one is on. The second one brings these four back to 1 0 1 1 and turns the others.' },
    { in: { lamps: [0, 1, 0, 1, 1], calls: [['flip', 1, 4], ['flip', 1, 4], ['count', 0, 4], ['flip', 0, 4], ['count', 0, 4]] }, out: [null, null, 3, null, 2], why: 'Two equal flips change nothing. When all five are flipped, the 3 that were on go off and the other 2 go on.' },
    { in: { lamps: [1, 1, 1], calls: [['flip', 1, 1], ['count', 0, 2], ['count', 1, 1]] }, out: [null, 2, 0], why: 'A stretch can be a single lamp. Here it goes off.' },
  ],
  limits: [
    { is: '1 to 50,000 lamps' },
    { is: '1 to 50,000 calls', so: 'If every call covers the whole pier, touching each lamp means 2.5 billion steps.' },
  ],
  hints: [
    'Of 100 lamps 37 are on. All 100 are flipped. How many are on now, and which lamps did you have to look at?',
    'Note at a whole part that it has been flipped, and correct its count. What does a second flip of the same part do to the note?',
    'You want the count of a small part, and above it lie several larger parts with such a note. Do you need to know in which order they were flipped, or only how many there are?',
  ],
  asks: {
    views: { lamps: LAMPS },
    *steps({ lamps }) {
      const now = [...lamps], flip = (a, b) => { for (let i = a; i <= b; i++) now[i] = 1 - now[i] }
      const draw = (say, tone = {}, span, vars = {}) => ({ say, vars, lamps: { cells: now, tone, span: span ? { stretch: span } : {} } })
      yield draw('Eight lamps. Lamps 0, 2, 3 and 6 are on.')
      flip(0, 3)
      yield draw('flip 0 3 changes each of these four: three go off, and lamp 1 goes on.', { now: range(0, 4) }, [0, 3])
      yield draw('count 1 2: of lamps 1 and 2 only one is on. The answer is 1.', { good: [1], pair: [2] }, [1, 2], { answer: 1 })
      flip(0, 7)
      yield draw('flip 0 7 changes all. Lamps 0 to 3 are flipped for the second time, so they shine again as in the beginning.', { now: range(0, 8) }, [0, 7])
      yield draw('count 1 5 is 4. Lamps 0 and 7 are on too, but they stand outside of the stretch.', { good: [2, 3, 4, 5], pair: [1], bad: [0, 7] }, [1, 5], { answer: 4 })
      flip(2, 3)
      yield draw('After flip 2 3 these two are off. In the whole row 4 lamps are on, which is the last answer.', { good: [0, 4, 5, 7], now: [2, 3] }, [0, 7], { answer: 4 })
    },
  },
  cases: [
    { name: 'One lamp', in: { lamps: [0], calls: [['count', 0, 0], ['flip', 0, 0], ['count', 0, 0], ['flip', 0, 0], ['count', 0, 0]] } },
    { name: 'The same stretch three times', in: { lamps: [1, 0, 0, 0, 1, 1, 0, 1], calls: [['flip', 0, 3], ['flip', 0, 3], ['flip', 0, 3], ['count', 0, 3], ['count', 0, 1], ['count', 3, 4]] } },
    { name: 'The same stretch twice', in: { lamps: [1, 1, 0, 0], calls: [['flip', 0, 3], ['flip', 0, 3], ['count', 0, 0], ['count', 1, 2], ['flip', 2, 3], ['flip', 2, 3], ['count', 3, 3]] } },
    { name: 'A flip inside of a flipped part', in: { lamps: [0, 0, 0, 0, 0, 0, 0, 0], calls: [['flip', 0, 7], ['flip', 2, 3], ['count', 0, 7], ['count', 0, 3], ['count', 2, 2]] } },
    { name: 'Three flips around one lamp', in: { lamps: [0, 0, 0, 0, 0, 0, 0, 0], calls: [['flip', 0, 7], ['flip', 0, 3], ['flip', 2, 3], ['count', 3, 3], ['count', 1, 1], ['count', 4, 7], ['count', 1, 4]] } },
    { name: 'Two flips that overlap', in: { lamps: [1, 1, 0, 0, 1, 0], calls: [['flip', 0, 3], ['flip', 2, 5], ['count', 0, 5], ['count', 2, 3], ['count', 4, 5]] } },
    { name: 'All on, then all off', in: { lamps: [1, 1, 1, 1, 1, 1, 1], calls: [['count', 0, 6], ['flip', 0, 6], ['count', 0, 6], ['count', 3, 5]] } },
    { name: 'All stretches after three flips', in: { lamps: [0, 1, 1, 0, 1], calls: [['flip', 1, 3], ['flip', 0, 1], ['flip', 0, 4], ...range(0, 5).flatMap((a) => range(a, 5).map((b) => ['count', a, b]))] } },
    { name: 'One question and no flip', in: { lamps: [1], calls: [['count', 0, 0]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    return {
      lamps: r.ints(n, 0, 1),
      calls: r.list(n > 8 ? n : r.int(2, 8), () => { const a = r.int(0, n - 1); return [r.chance(0.55) ? 'flip' : 'count', a, r.int(a, n - 1)] }),
    }
  },
  worst: (n) => ({ lamps: range(0, n).map((i) => (i % 3 ? 0 : 1)), calls: range(0, n).map((i) => (i % 2 ? ['count', Math.min(1, n - 1), Math.max(n - 2, Math.min(1, n - 1))] : ['flip', i % 5 < n ? i % 5 : 0, n - 1])) }),

  approaches: [
    {
      id: 'lamp-by-lamp',
      name: 'Go from lamp to lamp',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: both kinds of calls visit every lamp of their stretch, and that can be the whole pier.',
      idea: [
        'Keep a 1 or a 0 for each lamp. A flip turns x into 1 − x, lamp by lamp.',
        'For a question count the ones between the two ends.',
      ],
      right: 'Each lamp is changed by exactly those flips whose stretch contains it, at the moment they happen. So the list shows the pier as it is, and adding ones is the same as counting lamps that are on.',
      use: 'For a short pier. With whole machine words of 64 lamps, flipped by one operation each, it goes further than you may think.',
      views: { lamps: LAMPS },
      *steps({ lamps: given, calls }) {
        const lamps = [...given], out = []
        const draw = (at, say, vars, tone = {}, span, i) => ({ at, say, vars, lamps: { cells: lamps, tone, span: span ? { stretch: span } : {}, at: i === undefined ? {} : { i } } })
        yield draw('begin', 'Keep a 1 or a 0 for each lamp.', {})
        for (const [verb, a, b] of calls) {
          let on = 0
          for (let i = a; i <= b; i++) {
            const head = i === a ? `${verb} ${a} ${b}: lamp` : 'Lamp'
            if (verb === 'flip') {
              lamps[i] = 1 - lamps[i]
              yield draw('flip', `${head} ${i} was ${lamps[i] ? 'off, now it is on' : 'on, now it is off'}.`, {}, { kept: range(a, i), now: [i] }, [a, b], i)
            } else {
              on += lamps[i]
              yield draw('look', `${head} ${i} is ${lamps[i] ? `on. That makes ${on}` : `off. It stays at ${on}`}.`, { on }, { good: range(a, i).filter((j) => lamps[j]), now: [i] }, [a, b], i)
            }
          }
          out.push(verb === 'flip' ? null : on)
          if (verb === 'count') yield draw('answer', `The stretch ends here. The answer is ${on}.`, { on }, { good: range(a, b + 1).filter((j) => lamps[j]) }, [a, b])
        }
        return out
      },
      code: {
        python: `
class LampRow:
    def __init__(self, lamps):
        self.lamps = list(lamps)              #@ begin

    def flip(self, first, last):
        for i in range(first, last + 1):
            self.lamps[i] = 1 - self.lamps[i]   #@ flip

    def count(self, first, last):
        on = 0
        for i in range(first, last + 1):
            on += self.lamps[i]               #@ look
        return on                             #@ answer
`,
        js: `
class LampRow {
  constructor(lamps) {
    this.lamps = [...lamps];                  //@ begin
  }
  flip(first, last) {
    for (let i = first; i <= last; i++) this.lamps[i] = 1 - this.lamps[i];   //@ flip
  }
  count(first, last) {
    let on = 0;
    for (let i = first; i <= last; i++) on += this.lamps[i];   //@ look
    return on;                                //@ answer
  }
}
`,
        java: `
class LampRow {
  private final int[] lamps;

  LampRow(int[] lamps) {
    this.lamps = lamps.clone();               //@ begin
  }

  void flip(int first, int last) {
    for (int i = first; i <= last; i++) lamps[i] = 1 - lamps[i];   //@ flip
  }

  int count(int first, int last) {
    int on = 0;
    for (int i = first; i <= last; i++) on += lamps[i];   //@ look
    return on;                                //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LampRow {
  vector<int> lamps;

 public:
  LampRow(const vector<int>& lamps) : lamps(lamps) {}   //@ begin

  void flip(int first, int last) {
    for (int i = first; i <= last; i++) lamps[i] = 1 - lamps[i];   //@ flip
  }

  int count(int first, int last) {
    int on = 0;
    for (int i = first; i <= last; i++) on += lamps[i];   //@ look
    return on;                                //@ answer
  }
};
`,
      },
    },
    {
      id: 'a-switch-for-each-box',
      name: 'Give each box of lamps one switch',
      time: 'O(n + q√n)', space: 'O(n)',
      cost: 'There are about √n boxes with √n lamps each. A call touches whole boxes with one step each and at most two boxes lamp by lamp.',
      idea: [
        'Divide the row into boxes of about √n lamps. Each box has a count of its lamps that are on, and a switch that turns all of them round at once.',
        'When a whole box is flipped, press its switch. If 2 of 3 lamps were on, now 3 − 2 = 1 is on. No lamp is looked at.',
        'Lamps at the ends of the stretch are flipped one by one. Whether such a lamp shines is told by two things together: its own mark and the switch of its box. If the two differ, it is on.',
      ],
      right: 'When all lamps of a box change, those that were off are exactly those that are on afterwards. So the new count is the size minus the old one. The switch turns every lamp of the box in the same way, whenever it was pressed, and pressing it twice changes nothing. So one mark, yes or no, says all about it.',
      use: 'When you want to write it down quickly. For 50,000 lamps a call takes a few hundred steps.',
      views: { boxes: { type: 'intervals', label: 'on in each box (* turned), below the marks' }, real: REAL },
      *steps({ lamps: given, calls }) {
        const lamps = [...given], n = lamps.length, width = Math.ceil(Math.sqrt(n)), count = Math.ceil(n / width), out = [], boxOf = (i) => Math.floor(i / width), endOf = (b) => Math.min(n, (b + 1) * width)
        const on = range(0, count).map((b) => lamps.slice(b * width, endOf(b)).reduce((x, y) => x + y, 0)), turned = Array(count).fill(0)
        const real = () => lamps.map((x, i) => (x === turned[boxOf(i)] ? 0 : 1))
        const draw = (at, say, vars, tone = {}, span) => ({ at, say, vars, boxes: { bars: [...on.map((x, b) => [b * width, endOf(b), `${x}${turned[b] ? ' *' : ''}`]), ...lamps.map((x, i) => [i, i + 1, `${x}`])], row: [...on.map(() => 0), ...lamps.map(() => 1)], tone, at: span ? { begins: span[0], ends: span[1] + 1 } : {} }, real: { cells: real(), tone: {}, span: span ? { stretch: span } : {} } })
        yield draw('begin', `Boxes of ${width}. Above each one stands how many of its lamps are on. All switches are untouched.`, { width }, { good: range(0, count) })
        for (const [verb, a, b] of calls) {
          let i = a, total = 0
          const used = []
          while (i <= b) {
            const box = boxOf(i), whole = i % width === 0 && i + width - 1 <= b, head = i === a ? `${verb} ${a} ${b}: ` : '', from = i
            const one = head ? `lamp ${i}` : `Lamp ${i}`, all = head ? lampsIn(i, i + width - 1) : big(lampsIn(i, i + width - 1))
            i += whole ? width : 1
            if (verb === 'flip' && whole) {
              const was = on[box]
              on[box] = width - was
              turned[box] = 1 - turned[box]
              yield draw('box', `${head}${all} ${width === 1 ? 'is' : 'are'} a whole box with ${was} on. So now ${width} − ${was} = ${on[box]}. ${turned[box] ? 'Its switch is turned' : 'Its switch is back, the star goes'}, no lamp was touched.`, { width }, { now: [box] }, [a, b])
            } else if (verb === 'flip') {
              lamps[from] = 1 - lamps[from]
              const shines = lamps[from] !== turned[box]
              on[box] += shines ? 1 : -1
              yield draw('lamp', `${head}${one} is flipped by itself, its mark is ${lamps[from]} now. ${turned[box] ? 'The switch of its box is turned' : 'The switch of its box is untouched'}, so it goes ${shines ? 'on' : 'off'}.`, { width }, { now: [count + from], pair: [box] }, [a, b])
            } else {
              const shines = lamps[from] !== turned[box]
              total += whole ? on[box] : +shines
              yield draw(whole ? 'count-box' : 'count-lamp', whole ? `${head}${all} ${width === 1 ? 'is' : 'are'} a whole box, take its ${on[box]}. That makes ${total}.` : `${head}${one} has the mark ${lamps[from]}, and the switch of its box is ${turned[box] ? 'turned' : 'untouched'}. So it is ${shines ? `on. That makes ${total}` : `off. It stays at ${total}`}.`, { total }, { good: used, now: [whole ? box : count + from], ...(!whole && { pair: [box] }) }, [a, b])
              used.push(whole ? box : count + from)
            }
          }
          out.push(verb === 'flip' ? null : total)
          if (verb === 'count') yield draw('answer', `${used.length === 1 ? 'One look was' : `${used.length} looks were`} enough for ${b === a ? 'one lamp' : `${b - a + 1} lamps`}. The answer is ${total}.`, { total }, { good: used }, [a, b])
        }
        return out
      },
      code: {
        python: `
from math import ceil, sqrt


class LampRow:
    def __init__(self, lamps):
        self.lamps, self.width = list(lamps), ceil(sqrt(len(lamps)))
        self.on = [sum(lamps[i:i + self.width])   #@ begin
                   for i in range(0, len(lamps), self.width)]   #@ begin
        self.turned = [0] * len(self.on)      #@ begin

    def flip(self, first, last):
        i, width = first, self.width
        while i <= last:
            box = i // width
            if i % width == 0 and i + width - 1 <= last:
                self.on[box] = width - self.on[box]   #@ box
                self.turned[box] ^= 1         #@ box
                i += width
            else:
                self.lamps[i] ^= 1            #@ lamp
                self.on[box] += 1 if self.lamps[i] != self.turned[box] else -1   #@ lamp
                i += 1

    def count(self, first, last):
        i, width, total = first, self.width, 0
        while i <= last:
            box = i // width
            if i % width == 0 and i + width - 1 <= last:
                total += self.on[box]         #@ count-box
                i += width
            else:
                total += self.lamps[i] != self.turned[box]   #@ count-lamp
                i += 1
        return total                          #@ answer
`,
        js: `
class LampRow {
  constructor(lamps) {
    this.lamps = [...lamps];
    this.width = Math.ceil(Math.sqrt(lamps.length));
    this.on = Array(Math.ceil(lamps.length / this.width)).fill(0);
    this.turned = [...this.on];               //@ begin
    lamps.forEach((x, i) => { this.on[Math.floor(i / this.width)] += x; });   //@ begin
  }
  flip(first, last) {
    const { lamps, on, turned, width } = this;
    let i = first;
    while (i <= last) {
      const box = Math.floor(i / width);
      if (i % width === 0 && i + width - 1 <= last) {
        on[box] = width - on[box];            //@ box
        turned[box] ^= 1;                     //@ box
        i += width;
      } else {
        lamps[i] ^= 1;                        //@ lamp
        on[box] += lamps[i] !== turned[box] ? 1 : -1;   //@ lamp
        i++;
      }
    }
  }
  count(first, last) {
    const { lamps, on, turned, width } = this;
    let i = first, total = 0;
    while (i <= last) {
      const box = Math.floor(i / width);
      if (i % width === 0 && i + width - 1 <= last) {
        total += on[box];                     //@ count-box
        i += width;
      } else {
        if (lamps[i] !== turned[box]) total++;   //@ count-lamp
        i++;
      }
    }
    return total;                             //@ answer
  }
}
`,
        java: `
class LampRow {
  private final int[] lamps, on, turned;
  private final int width;

  LampRow(int[] lamps) {
    this.lamps = lamps.clone();
    width = (int) Math.ceil(Math.sqrt(lamps.length));
    on = new int[width];
    turned = new int[width];                  //@ begin
    for (int i = 0; i < lamps.length; i++) on[i / width] += lamps[i];   //@ begin
  }

  void flip(int first, int last) {
    int i = first;
    while (i <= last) {
      int box = i / width;
      if (i % width == 0 && i + width - 1 <= last) {
        on[box] = width - on[box];            //@ box
        turned[box] ^= 1;                     //@ box
        i += width;
      } else {
        lamps[i] ^= 1;                        //@ lamp
        on[box] += lamps[i] != turned[box] ? 1 : -1;   //@ lamp
        i++;
      }
    }
  }

  int count(int first, int last) {
    int i = first, total = 0;
    while (i <= last) {
      int box = i / width;
      if (i % width == 0 && i + width - 1 <= last) {
        total += on[box];                     //@ count-box
        i += width;
      } else {
        if (lamps[i] != turned[box]) total++;   //@ count-lamp
        i++;
      }
    }
    return total;                             //@ answer
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

class LampRow {
  vector<int> lamps, on, turned;
  int width;

 public:
  LampRow(const vector<int>& lamps) : lamps(lamps) {
    width = ceil(sqrt(lamps.size()));
    on.assign(width, 0);
    turned.assign(width, 0);                  //@ begin
    for (int i = 0; i < (int)lamps.size(); i++) on[i / width] += lamps[i];   //@ begin
  }

  void flip(int first, int last) {
    int i = first;
    while (i <= last) {
      int box = i / width;
      if (i % width == 0 && i + width - 1 <= last) {
        on[box] = width - on[box];            //@ box
        turned[box] ^= 1;                     //@ box
        i += width;
      } else {
        lamps[i] ^= 1;                        //@ lamp
        on[box] += lamps[i] != turned[box] ? 1 : -1;   //@ lamp
        i++;
      }
    }
  }

  int count(int first, int last) {
    int i = first, total = 0;
    while (i <= last) {
      int box = i / width;
      if (i % width == 0 && i + width - 1 <= last) {
        total += on[box];                     //@ count-box
        i += width;
      } else {
        if (lamps[i] != turned[box]) total++;   //@ count-lamp
        i++;
      }
    }
    return total;                             //@ answer
  }
};
`,
      },
    },
    {
      id: 'marks-that-stay',
      name: 'A tree of switches that stay where they are',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'A call splits at most two parts per level, and there are 17 levels for 50,000 lamps. A flip of a whole part is one subtraction and one mark.',
      idea: [
        'Put boxes into larger boxes: pairs, fours, eights, up to the whole row. Each part has a count and a switch. A flip presses the switches of the few largest parts that make up the stretch.',
        'A switch is never passed on to the parts below, it stays where it was pressed. So the counts below it do not know about it.',
        'On the way down to a small part count the turned switches above it. If their number is odd, turn the count round: size minus count. If it is even, they cancel each other and the count is right as it is.',
      ],
      right: 'For a single lamp only one thing matters: is it flipped an even or an odd number of times? The order makes no difference, so no switch has to wait for another one or be handed on. Each part knows about its own switch and those below, and the way down passes all others. Together that is every flip that concerns the lamp.',
      use: 'When there are many lamps and many calls. Marks that stay in place work whenever the order of the changes does not matter, for additions too.',
      views: { parts: { type: 'intervals', label: 'stored count, * turns all below it' }, real: REAL },
      *steps({ lamps: given, calls }) {
        const n = given.length, real = [...given], out = []
        let size = 1
        while (size < n) size *= 2
        const on = Array(2 * size).fill(0), turned = Array(2 * size).fill(false), levelOf = (i) => 31 - Math.clz32(i)
        const wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i), name = (i) => lampsIn(start(i), start(i) + wide(i) - 1)
        const all = range(1, 2 * size), spare = all.filter((i) => start(i) >= n)
        given.forEach((x, i) => { on[size + i] = x })
        for (let i = size - 1; i > 0; i--) on[i] = on[2 * i] + on[2 * i + 1]
        let span, used = [], head = '', way = []
        const draw = (at, text, vars, tone = {}) => {
          const say = head ? `${head}: ${text}` : big(text), taken = new Set(Object.values(tone).flat())
          head = ''
          const tones = { gone: spare.filter((i) => !taken.has(i)), good: used.filter((i) => !taken.has(i)), kept: way.filter((i) => turned[i] && !taken.has(i)), ...tone }
          return { at, say, vars, parts: { bars: all.map((i) => [start(i), start(i) + wide(i), start(i) >= n ? '' : `${on[i]}${turned[i] && wide(i) > 1 ? ' *' : ''}`]), row: all.map(levelOf), tone: Object.fromEntries(Object.entries(tones).map(([t, l]) => [t, l.map((i) => i - 1)])), at: span ? { begins: span[0], ends: span[1] + 1 } : {} }, real: { cells: real, tone: {}, span: span ? { stretch: span } : {} } }
        }
        yield draw('build', `The lamps are at the bottom. Every part above stores how many of its lamps are on${size > n ? ', empty places count 0' : ''}.`, {})
        const inside = (i, a, b) => a <= start(i) && start(i) + wide(i) - 1 <= b
        const halves = (i, a, b) => [2 * i, 2 * i + 1].filter((j) => a < start(j) + wide(j) && b >= start(j)), where = (list) => (list.length === 2 ? 'both halves' : `the ${list[0] % 2 ? 'right' : 'left'} half`)
        function* flip(i, a, b) {
          if (inside(i, a, b)) {
            const was = on[i]
            on[i] = wide(i) - was
            turned[i] = !turned[i]
            yield draw('whole', wide(i) === 1 ? `${name(i)} is flipped: ${was} becomes ${on[i]}.` : `${name(i)} are flipped as a whole. ${was} of ${wide(i)} ${was === 1 ? 'was' : 'were'} on, so now ${wide(i)} − ${was} = ${on[i]}. ${turned[i] ? 'A star says that all below is turned.' : 'It was turned already, so the star goes away again.'}`, {}, { now: [i] })
            return
          }
          const next = halves(i, a, b)
          yield draw('cut', `${name(i)} are not flipped as a whole. Go on in ${where(next)}.${turned[i] ? ' The star may stay here, the order of flips does not matter.' : ''}`, {}, { now: [i] })
          for (const j of next) yield* flip(j, a, b)
          const both = on[2 * i] + on[2 * i + 1]
          on[i] = turned[i] ? wide(i) - both : both
          yield draw('join', `${name(i)}: the halves say ${on[2 * i]} + ${on[2 * i + 1]} = ${both}. ${turned[i] ? `But they do not know of the star here, it turns them: ${wide(i)} − ${both} = ${on[i]}.` : 'There is no star here, so that is the count.'}`, {}, { now: [i], pair: [2 * i, 2 * i + 1] })
        }
        let total = 0
        function* ask(i, a, b, stars) {
          if (inside(i, a, b)) {
            const odd = stars % 2 === 1, x = odd ? wide(i) - on[i] : on[i]
            total += x
            yield draw('take', `${name(i)}: ${on[i]} stored. ${stars === 0 ? 'No star above, take it' : `${stars} ${stars === 1 ? 'star' : 'stars'} above, ${odd ? `so turn it: ${wide(i)} − ${on[i]} = ${x}` : 'they cancel each other, take it'}`}.${used.length ? ` Together ${total}.` : ''}`, { stars, total }, { now: [i] })
            used.push(i)
            return
          }
          const next = halves(i, a, b), below = stars + (turned[i] ? 1 : 0)
          way = [...way, i]
          yield draw('carry', `${name(i)} ${turned[i] ? `have a star, remember it. Going down we have ${below === 1 ? 'one star' : `${below} stars`} above us now.` : 'have no star.'} Go on in ${where(next)}.`, { stars: below, total }, { now: [i] })
          for (const j of next) yield* ask(j, a, b, below)
          way = way.filter((j) => j !== i)
        }
        for (const [verb, a, b] of calls) {
          span = [a, b]; used = []; total = 0; way = []
          head = `${verb} ${a} ${b}`
          if (verb === 'flip') { for (let i = a; i <= b; i++) real[i] = 1 - real[i]; yield* flip(1, a, b); out.push(null); continue }
          yield* ask(1, a, b, 0)
          out.push(total)
          yield draw('answer', `${used.length === 1 ? 'one part was' : `${used.length} parts were`} enough: ${lit(total)}.`, { total })
        }
        return out
      },
      code: {
        python: `
class LampRow:
    def __init__(self, lamps):
        self.size = 1
        while self.size < len(lamps):
            self.size *= 2
        self.on = [0] * self.size + list(lamps) + [0] * (self.size - len(lamps))
        self.turned = [False] * (2 * self.size)
        for i in range(self.size - 1, 0, -1):
            self.on[i] = self.on[2 * i] + self.on[2 * i + 1]   #@ build

    def flip(self, first, last):
        def visit(i, lo, hi):
            if last < lo or hi < first:
                return
            if first <= lo and hi <= last:
                self.on[i] = hi - lo + 1 - self.on[i]   #@ whole
                self.turned[i] = not self.turned[i]     #@ whole
                return
            middle = (lo + hi) // 2
            visit(2 * i, lo, middle)                    #@ cut
            visit(2 * i + 1, middle + 1, hi)            #@ cut
            both = self.on[2 * i] + self.on[2 * i + 1]  #@ join
            self.on[i] = hi - lo + 1 - both if self.turned[i] else both   #@ join

        visit(1, 0, self.size - 1)

    def count(self, first, last):
        def ask(i, lo, hi, odd):
            if last < lo or hi < first:
                return 0
            if first <= lo and hi <= last:
                return hi - lo + 1 - self.on[i] if odd else self.on[i]   #@ take
            middle = (lo + hi) // 2
            below = odd != self.turned[i]               #@ carry
            return ask(2 * i, lo, middle, below) + ask(2 * i + 1, middle + 1, hi, below)

        return ask(1, 0, self.size - 1, False)          #@ answer
`,
        js: `
class LampRow {
  constructor(lamps) {
    this.size = 1;
    while (this.size < lamps.length) this.size *= 2;
    this.on = Array(2 * this.size).fill(0);
    this.turned = Array(2 * this.size).fill(false);
    lamps.forEach((x, i) => { this.on[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) {
      this.on[i] = this.on[2 * i] + this.on[2 * i + 1];   //@ build
    }
  }
  flip(first, last) {
    const { on, turned } = this;
    const visit = (i, lo, hi) => {
      if (last < lo || hi < first) return;
      if (first <= lo && hi <= last) {
        on[i] = hi - lo + 1 - on[i];                    //@ whole
        turned[i] = !turned[i];                         //@ whole
        return;
      }
      const middle = (lo + hi) >> 1;
      visit(2 * i, lo, middle);                         //@ cut
      visit(2 * i + 1, middle + 1, hi);                 //@ cut
      const both = on[2 * i] + on[2 * i + 1];           //@ join
      on[i] = turned[i] ? hi - lo + 1 - both : both;    //@ join
    };
    visit(1, 0, this.size - 1);
  }
  count(first, last) {
    const { on, turned } = this;
    const ask = (i, lo, hi, odd) => {
      if (last < lo || hi < first) return 0;
      if (first <= lo && hi <= last) return odd ? hi - lo + 1 - on[i] : on[i];   //@ take
      const middle = (lo + hi) >> 1;
      const below = odd !== turned[i];                  //@ carry
      return ask(2 * i, lo, middle, below) + ask(2 * i + 1, middle + 1, hi, below);
    };
    return ask(1, 0, this.size - 1, false);             //@ answer
  }
}
`,
        java: `
class LampRow {
  private final int size;
  private final int[] on;
  private final boolean[] turned;

  LampRow(int[] lamps) {
    int width = 1;
    while (width < lamps.length) width *= 2;
    size = width;
    on = new int[2 * size];
    turned = new boolean[2 * size];
    System.arraycopy(lamps, 0, on, size, lamps.length);
    for (int i = size - 1; i > 0; i--) on[i] = on[2 * i] + on[2 * i + 1];   //@ build
  }

  void flip(int first, int last) {
    visit(1, 0, size - 1, first, last);
  }

  private void visit(int i, int lo, int hi, int first, int last) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) {
      on[i] = hi - lo + 1 - on[i];                      //@ whole
      turned[i] = !turned[i];                           //@ whole
      return;
    }
    int middle = (lo + hi) / 2;
    visit(2 * i, lo, middle, first, last);              //@ cut
    visit(2 * i + 1, middle + 1, hi, first, last);      //@ cut
    int both = on[2 * i] + on[2 * i + 1];               //@ join
    on[i] = turned[i] ? hi - lo + 1 - both : both;      //@ join
  }

  int count(int first, int last) {
    return ask(1, 0, size - 1, first, last, false);     //@ answer
  }

  private int ask(int i, int lo, int hi, int first, int last, boolean odd) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return odd ? hi - lo + 1 - on[i] : on[i];   //@ take
    int middle = (lo + hi) / 2;
    boolean below = odd != turned[i];                   //@ carry
    return ask(2 * i, lo, middle, first, last, below)
        + ask(2 * i + 1, middle + 1, hi, first, last, below);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LampRow {
  int size = 1;
  vector<int> on;
  vector<char> turned;

  void visit(int i, int lo, int hi, int first, int last) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) {
      on[i] = hi - lo + 1 - on[i];                      //@ whole
      turned[i] = !turned[i];                           //@ whole
      return;
    }
    int middle = (lo + hi) / 2;
    visit(2 * i, lo, middle, first, last);              //@ cut
    visit(2 * i + 1, middle + 1, hi, first, last);      //@ cut
    int both = on[2 * i] + on[2 * i + 1];               //@ join
    on[i] = turned[i] ? hi - lo + 1 - both : both;      //@ join
  }

  int ask(int i, int lo, int hi, int first, int last, bool odd) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return odd ? hi - lo + 1 - on[i] : on[i];   //@ take
    int middle = (lo + hi) / 2;
    bool below = odd != (bool)turned[i];                //@ carry
    return ask(2 * i, lo, middle, first, last, below)
        + ask(2 * i + 1, middle + 1, hi, first, last, below);
  }

 public:
  LampRow(const vector<int>& lamps) {
    while (size < (int)lamps.size()) size *= 2;
    on.assign(2 * size, 0);
    turned.assign(2 * size, false);
    for (int i = 0; i < (int)lamps.size(); i++) on[size + i] = lamps[i];
    for (int i = size - 1; i > 0; i--) on[i] = on[2 * i] + on[2 * i + 1];   //@ build
  }

  void flip(int first, int last) {
    visit(1, 0, size - 1, first, last);
  }

  int count(int first, int last) {
    return ask(1, 0, size - 1, first, last, false);     //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not look at the marks above',
      js: `
class LampRow {
  constructor(lamps) {
    this.size = 1;
    while (this.size < lamps.length) this.size *= 2;
    this.on = Array(2 * this.size).fill(0);
    this.turned = Array(2 * this.size).fill(false);
    lamps.forEach((x, i) => { this.on[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.on[i] = this.on[2 * i] + this.on[2 * i + 1];
  }
  flip(first, last, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) { this.on[i] = hi - lo + 1 - this.on[i]; this.turned[i] = !this.turned[i]; return; }
    const middle = (lo + hi) >> 1;
    this.flip(first, last, 2 * i, lo, middle);
    this.flip(first, last, 2 * i + 1, middle + 1, hi);
    const both = this.on[2 * i] + this.on[2 * i + 1];
    this.on[i] = this.turned[i] ? hi - lo + 1 - both : both;
  }
  count(first, last, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return this.on[i];
    const middle = (lo + hi) >> 1;
    return this.count(first, last, 2 * i, lo, middle) + this.count(first, last, 2 * i + 1, middle + 1, hi);
  }
}
`,
    },
    {
      name: 'Forgets the own mark when adding up the halves',
      js: `
class LampRow {
  constructor(lamps) {
    this.size = 1;
    while (this.size < lamps.length) this.size *= 2;
    this.on = Array(2 * this.size).fill(0);
    this.turned = Array(2 * this.size).fill(false);
    lamps.forEach((x, i) => { this.on[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.on[i] = this.on[2 * i] + this.on[2 * i + 1];
  }
  flip(first, last, i = 1, lo = 0, hi = this.size - 1) {
    if (last < lo || hi < first) return;
    if (first <= lo && hi <= last) { this.on[i] = hi - lo + 1 - this.on[i]; this.turned[i] = !this.turned[i]; return; }
    const middle = (lo + hi) >> 1;
    this.flip(first, last, 2 * i, lo, middle);
    this.flip(first, last, 2 * i + 1, middle + 1, hi);
    this.on[i] = this.on[2 * i] + this.on[2 * i + 1];
  }
  count(first, last, i = 1, lo = 0, hi = this.size - 1, odd = false) {
    if (last < lo || hi < first) return 0;
    if (first <= lo && hi <= last) return odd ? hi - lo + 1 - this.on[i] : this.on[i];
    const middle = (lo + hi) >> 1, below = odd !== this.turned[i];
    return this.count(first, last, 2 * i, lo, middle, below) + this.count(first, last, 2 * i + 1, middle + 1, hi, below);
  }
}
`,
    },
    {
      name: 'Marks a part as turned and never takes it back',
      js: `
class LampRow {
  constructor(lamps) { this.lamps = [...lamps]; this.flips = []; }
  flip(first, last) {
    if (!this.flips.some(([a, b]) => a === first && b === last)) this.flips.push([first, last]);
  }
  count(first, last) {
    let on = 0;
    for (let i = first; i <= last; i++) on += (this.lamps[i] + this.flips.filter(([a, b]) => a <= i && i <= b).length) % 2;
    return on;
  }
}
`,
    },
    {
      name: 'Switches all lamps of the stretch on',
      js: `
class LampRow {
  constructor(lamps) { this.lamps = [...lamps]; }
  flip(first, last) { this.lamps.fill(1, first, last + 1); }
  count(first, last) { return this.lamps.slice(first, last + 1).filter((x) => x === 1).length; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the count of a small part', text: 'A part only knows of flips that were noted at itself or below. If there is a mark above it, its count is turned round. So the way down has to remember the marks it passes.', wrong: 'Does not look at the marks above', shows: { lamps: [1, 0], calls: [['flip', 0, 1], ['count', 0, 0]] } },
    { title: 'Forgetting the own mark', text: 'After a flip further below, a part adds up its halves again. But the halves do not know that this part itself is turned. Without that the mark is lost in the count and still there on the way down.', wrong: 'Forgets the own mark when adding up the halves', shows: { lamps: [0, 0, 0, 0], calls: [['flip', 0, 3], ['flip', 0, 0], ['count', 0, 3]] } },
    { title: 'Setting the mark instead of turning it', text: 'The second flip of a part does not set the mark once more, it takes it away. A mark is yes or no, and each flip changes it to the other one.', wrong: 'Marks a part as turned and never takes it back', shows: { lamps: [1, 0], calls: [['flip', 0, 1], ['flip', 0, 1], ['count', 0, 0]] } },
    { title: 'Reading flip as switch on', text: 'A flip does not make all lamps equal. Those that were on go off. Only the difference between the lamps stays the same.', wrong: 'Switches all lamps of the stretch on', shows: { lamps: [1], calls: [['flip', 0, 0], ['count', 0, 0]] } },
  ],
  questions: [
    { q: 'Why do the marks not have to be handed on here?', a: 'Because the order of flips makes no difference. With “set all to one value” a newer order has to win over an older one, so the old ones must move out of the way first. Here you only count how many marks lie above a lamp.' },
    { q: 'May I hand them on all the same?', a: 'Yes, many people write it so: before going deeper, turn both halves and take the mark away. The counts are right then without remembering anything on the way. It writes a little more, the answer is the same.' },
    { q: 'What if a call can also switch a whole stretch on or off?', a: 'Then the order matters again. A part gets either the note “all on”, “all off” or “turned”, and notes have to be handed on before a new one goes below them. Turning “all on” gives “all off”.' },
    { q: 'How do I find out whether one single lamp is on?', a: 'Ask for a stretch of one lamp. If nothing else is ever asked, a Fenwick tree is shorter: note where each flip begins and where it stops, and add up the notes up to the lamp. An odd number means that it is turned.' },
    { q: 'Does it work with three colours in a circle?', a: 'Yes. Instead of one count keep three for each part, one per colour. A flip moves them round by one place, and the mark counts modulo 3 how often that happened.' },
  ],
  related: ['fill-a-range-with-one-value', 'add-to-a-range-ask-for-a-range', 'parts-of-a-segment-tree-for-a-range', 'smallest-value-in-a-range-with-changes'],
}
