const MOST = 1000000000
const entries = (k) => (k === 1 ? 'one entry' : `${k} entries`)
const signed = (x) => (x < 0 ? `(${x})` : `${x}`)
// What stands on the pad after these calls, for the generators and the check of the input
const press = (pad, [key, x]) => {
  if (key === 'add') pad.push(x)
  else if (key === 'twice') pad.push(2 * pad.at(-1))
  else if (key === 'both') pad.push(pad.at(-1) + pad.at(-2))
  else if (key === 'undo') pad.pop()
}
const times = (k, call) => Array.from({ length: k }, () => call)

export default {
  rank: 10004,
  title: 'Points with an undo key',
  also: ['baseball game', 'score keeper with undo', 'stack simulation of scores'],
  level: 'easy',
  sections: ['design'],
  parts: { 'stacks-and-queues': 'simulate', design: 'undo-and-versions' },
  tags: ['stack', 'simulation', 'design'],
  topics: ['stacks'],
  about: 'A pad for card evenings writes down points, doubles the last entry, adds the last two and takes entries back.',

  task: [
    'For card evenings you write an app that keeps the points of one player. It has five keys, and you build them as a class `ScorePad`. The pad is empty at the beginning.',
    '`add(points)` writes the points as a new entry, and they can be negative. `twice()` writes a new entry with twice the last one. `both()` writes a new entry with the sum of the last two. The old entries stay where they are. `undo()` takes the last entry off the pad, whichever key wrote it, and can be pressed again for the one before.',
    '`total()` returns the sum of all entries that stand on the pad, or 0 if there are none. The other keys return nothing. No key is pressed when the entries it needs are missing.',
  ],
  call: {
    kind: 'class',
    name: 'ScorePad',
    takes: { calls: { type: 'calls', label: 'Keys, one after the other', min: -MOST, max: MOST, least: 1, upTo: 200000, most: 12 } },
    does: { add: { takes: { points: 'int' } }, twice: {}, both: {}, undo: {}, total: { gives: 'long' } },
    valid({ calls }) {
      const pad = [], needs = { twice: 1, both: 2, undo: 1 }
      for (const call of calls) {
        if (pad.length < needs[call[0]]) return `\`${call[0]}\` is pressed while ${pad.length === 1 ? 'only one entry is' : 'no entry is'} on the pad.`
        press(pad, call)
        if (Math.abs(pad.at(-1) ?? 0) > MOST) return 'No entry may leave the range from -1,000,000,000 to 1,000,000,000.'
      }
    },
  },
  examples: [
    { in: { calls: [['add', 8], ['add', 3], ['both'], ['total'], ['undo'], ['twice'], ['total'], ['undo'], ['undo'], ['total']] }, out: [null, null, null, 22, null, null, 17, null, null, 8], why: 'The first total is 8 + 3 + 11 = 22. Then the 11 goes, so the last entry is the 3 again, and `twice` writes a 6: 8 + 3 + 6 = 17. After two more steps back only the 8 is left.' },
    { in: { calls: [['add', -4], ['add', 9], ['both'], ['both'], ['total']] }, out: [null, null, null, null, 24], why: 'The first `both` writes -4 + 9 = 5, the second one 9 + 5 = 14. The total is -4 + 9 + 5 + 14 = 24.' },
    { in: { calls: [['total'], ['add', 7], ['undo'], ['total']] }, out: [0, null, null, 0], why: 'An empty pad has the total 0, before the first entry and after the last one is gone.' },
  ],
  limits: [
    { is: 'Up to 200,000 keys', so: 'If each `total` adds up the whole pad, that can be 10 billion additions.' },
    { is: 'Each entry between -1,000,000,000 and 1,000,000,000', so: 'A single entry fits into 32 bits. The sum of many does not, so the total needs 64.' },
  ],
  hints: [
    'Which entries do the keys look at? Is there a key that needs anything from the middle of the pad?',
    'After `undo` the next key has to see the entry from before. One variable for the last entry does not do. Which structure brings back what lay below?',
    'The total changes by one entry with each key. So you need not add up the whole pad, if you know what comes and what goes.',
  ],
  asks: {
    views: { pad: { type: 'row', label: 'entries on the pad', index: false } },
    *steps() {
      const draw = (say, cells, tone = {}) => ({ say, pad: { cells, tone } })
      yield draw('Two entries are written down, 8 and 3.', [8, 3], { now: [0, 1] })
      yield draw('`both` writes their sum, 11, as a new entry. The 8 and the 3 stay. The total is 22.', [8, 3, 11], { pair: [0, 1], good: [2] })
      yield draw('`undo` takes the last entry away. From now on the 11 counts nowhere.', [8, 3, 11], { bad: [2] })
      yield draw('`twice` looks at the last entry on the pad. That is the 3, so a 6 is written. The total is 17.', [8, 3, 6], { pair: [1], good: [2] })
      yield draw('Two more steps back: first the 6 goes, then the 3. The total is 8.', [8, 3, 6], { bad: [1, 2], good: [0] })
    },
  },
  hidden: [
    { name: 'Nothing but a total', in: { calls: [['total']] }, breaks: 'Reading the last entry of an empty pad. The total is 0 before anything is written.' },
    { name: 'Two steps back', in: { calls: [['add', 4], ['add', 6], ['add', 9], ['undo'], ['undo'], ['twice'], ['total']] }, breaks: 'Remembering one entry before the last and no more. After two steps back `twice` has to see the 4.', catches: ['Can go back one step only', 'Doubles an entry that was taken back'] },
    { name: 'The last two stay', in: { calls: [['add', 1], ['add', 2], ['both'], ['total']] }, breaks: 'Taking the two numbers off the pad, as a calculator does. Here they stay, so the total is 1 + 2 + 3.', catches: ['Takes the last two away when it adds them'] },
    { name: 'Twice and back', in: { calls: [['add', 5], ['twice'], ['undo'], ['total']] }, breaks: 'Writing the doubled number over the old one. Then `undo` takes the 5 away as well.', catches: ['Writes the doubled entry over the old one'] },
    { name: 'The last two after a step back', in: { calls: [['add', 2], ['add', 3], ['add', 10], ['undo'], ['both'], ['total']] }, breaks: 'Adding up an entry that is gone. The last two are 2 and 3 again, so `both` writes 5.', catches: ['Doubles an entry that was taken back'] },
    { name: 'Points below zero', in: { calls: [['add', -6], ['twice'], ['add', 1], ['both'], ['total']] }, breaks: 'Treating a minus as something special. Twice -6 is -12, and -12 + 1 is -11.', catches: ['Takes the last two away when it adds them'] },
    { name: 'A zero is an entry', in: { calls: [['add', 7], ['add', 0], ['both'], ['twice'], ['undo'], ['undo'], ['twice'], ['total']] }, breaks: 'Taking 0 for “no entry”. After the two steps back the last entry is the 0, and twice 0 is 0.', catches: ['Doubles an entry that was taken back'] },
    { name: 'Three very good rounds', in: { calls: [['add', MOST], ['add', MOST], ['add', MOST], ['total']] }, breaks: 'A total in 32 bits. Three billion do not fit, and the sum turns negative.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, totals at the end', size: 200000, make: 'worst', breaks: 'Adding up the whole pad for each total. 100,000 times 100,000 entries make 10 billion additions.', catches: ['strike-out'] },
    { name: 'Largest size, all taken back', size: 200000, make: (r, n) => ({ calls: [...times(n >> 1, 0).map((_, i) => ['add', i % 2 ? -MOST : MOST]), ...times((n >> 1) - 1, ['undo']), ['total']] }), want: ({ calls }) => calls.map(([key]) => (key === 'total' ? MOST : null)), breaks: 'Walking back over struck entries again and again. With each step back the way gets longer.', catches: ['strike-out'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'A total that drifts away from the pad. Every key has to change both by the same entry.', catches: ['strike-out', 'Doubles an entry that was taken back', 'Takes the last two away when it adds them', 'Adds up in 32 bits'] },
  ],
  random: (r, n = r.int(2, 11)) => {
    const calls = [], pad = [], big = n > 11
    while (calls.length < n) {
      const last = calls.length === n - 1, key = last ? 'total' : r.pick(big ? ['add', 'add', 'add', 'twice', 'both', 'undo', 'total'] : ['add', 'add', 'twice', 'both', 'undo', 'undo', 'total'])
      const call = key === 'add' ? ['add', big ? r.int(-MOST, MOST) : r.int(-6, 9)] : [key], next = pad.slice(-3)
      if (pad.length < ({ twice: 1, both: 2, undo: 1 }[key] ?? 0)) continue
      press(next, call)
      if (Math.abs(next.at(-1) ?? 0) > (big ? MOST : 2000)) continue
      press(pad, call)
      calls.push(call)
    }
    return { calls }
  },
  worst: (n) => ({ calls: times(n, 0).map((_, i) => (i < n >> 1 ? ['add', (i * 7919) % 20001 - 10000] : ['total'])) }),

  approaches: [
    {
      id: 'strike-out',
      name: 'Strike entries out as on paper',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n keys in total. Each `total` reads every entry that was ever written, and the other keys may have to walk back over many struck ones.',
      idea: [
        'Do it as with pen and paper: nothing is rubbed out. `undo` draws a line through the last entry that still stands.',
        'To find the last entry, go back from the end of the list and skip the struck ones. For a total add up all entries without a line.',
      ],
      right: 'An entry without a line is one that nobody took back. Going back from the end finds the youngest of them first, and that is the last entry on the pad. So every key sees exactly the entries it should see.',
      use: 'If the whole course of the evening has to stay readable, with the entries that were taken back. For long lists it is too slow.',
      views: { paper: { type: 'row', label: 'everything that was written', index: false } },
      *steps({ calls }) {
        const points = [], struck = [], out = []
        const standing = (i) => { for (i--; i >= 0 && struck[i]; i--); return i }
        const gone = () => struck.flatMap((s, i) => (s ? [i] : []))
        yield { at: 'begin', say: 'The paper is empty. Every entry will get a mark that says whether it is struck out.', vars: {}, paper: { cells: [] } }
        for (const [key, x] of calls) {
          if (key === 'total') {
            const sum = points.reduce((s, p, i) => (struck[i] ? s : s + p), 0), on = points.flatMap((p, i) => (struck[i] ? [] : [i]))
            out.push(sum)
            yield { at: 'total', say: points.length ? `\`total\` reads the whole paper and adds up what is not struck out: ${on.length > 1 && on.length < 7 ? `${on.map((i, k) => (k ? signed(points[i]) : points[i])).join(' + ')} = ${sum}` : sum}.` : '`total`: nothing is written yet, so the sum is 0.', vars: { total: sum }, paper: { cells: points, tone: { gone: gone(), good: on } } }
            continue
          }
          out.push(null)
          const i = standing(points.length), h = i < 0 ? -1 : standing(i), skip = points.length - 1 - i
          if (key === 'undo') {
            struck[i] = true
            yield { at: ['find', 'undo'], say: `\`undo\` looks for the last entry that still stands${skip ? `, skips ${skip === 1 ? 'one struck one' : `${skip} struck ones`}` : ''} and draws a line through the ${points[i]}.`, vars: {}, paper: { cells: points, tone: { gone: gone().filter((k) => k !== i), bad: [i] } } }
            continue
          }
          const value = key === 'add' ? x : key === 'twice' ? 2 * points[i] : points[i] + points[h]
          points.push(value)
          struck.push(false)
          yield {
            at: key === 'add' ? 'write' : ['find', key, 'write'],
            say: key === 'add' ? `\`add\` writes ${x} at the end.` : key === 'twice' ? `\`twice\` finds the ${points[i]}, the last one without a line, and writes ${value}.` : `\`both\` finds the last two without a line, ${points[h]} and ${points[i]}, and writes ${value}.`,
            vars: {}, paper: { cells: points, tone: { gone: gone(), pair: key === 'add' ? [] : key === 'twice' ? [i] : [h, i], now: [points.length - 1] } },
          }
        }
        yield { at: [], say: `All ${calls.length === 1 ? 'is done' : `${calls.length} keys are done`}. Struck entries stay on the paper and are read each time.`, vars: {}, paper: { cells: points, tone: { gone: gone() } } }
        return out
      },
      code: {
        python: `
class ScorePad:
    def __init__(self):
        self.points = []                         #@ begin
        self.struck = []                         #@ begin

    def standing(self, i):
        i -= 1                                   #@ find
        while self.struck[i]:                    #@ find
            i -= 1
        return i                                 #@ find

    def add(self, points):
        self.points.append(points)               #@ write
        self.struck.append(False)                #@ write

    def twice(self):
        i = self.standing(len(self.points))      #@ twice
        self.add(2 * self.points[i])             #@ twice

    def both(self):
        i = self.standing(len(self.points))      #@ both
        h = self.standing(i)                     #@ both
        self.add(self.points[i] + self.points[h])   #@ both

    def undo(self):
        self.struck[self.standing(len(self.points))] = True   #@ undo

    def total(self):
        total = 0                                #@ total
        for i in range(len(self.points)):        #@ total
            if not self.struck[i]:
                total += self.points[i]
        return total                             #@ total
`,
        js: `
class ScorePad {
  constructor() {
    this.points = [];                            //@ begin
    this.struck = [];                            //@ begin
  }
  standing(i) {
    i--;                                         //@ find
    while (this.struck[i]) i--;                  //@ find
    return i;                                    //@ find
  }
  add(points) {
    this.points.push(points);                    //@ write
    this.struck.push(false);                     //@ write
  }
  twice() {
    const i = this.standing(this.points.length);   //@ twice
    this.add(2 * this.points[i]);                //@ twice
  }
  both() {
    const i = this.standing(this.points.length), h = this.standing(i);   //@ both
    this.add(this.points[i] + this.points[h]);   //@ both
  }
  undo() {
    this.struck[this.standing(this.points.length)] = true;   //@ undo
  }
  total() {
    let total = 0;                               //@ total
    for (let i = 0; i < this.points.length; i++) {   //@ total
      if (!this.struck[i]) total += this.points[i];
    }
    return total;                                //@ total
  }
}
`,
        java: `
import java.util.*;

class ScorePad {
  private final List<Integer> points = new ArrayList<>();   //@ begin
  private final List<Boolean> struck = new ArrayList<>();   //@ begin

  private int standing(int i) {
    i--;                                         //@ find
    while (struck.get(i)) i--;                   //@ find
    return i;                                    //@ find
  }

  void add(int p) {
    points.add(p);                               //@ write
    struck.add(false);                           //@ write
  }

  void twice() {
    int i = standing(points.size());             //@ twice
    add(2 * points.get(i));                      //@ twice
  }

  void both() {
    int i = standing(points.size()), h = standing(i);   //@ both
    add(points.get(i) + points.get(h));          //@ both
  }

  void undo() {
    struck.set(standing(points.size()), true);   //@ undo
  }

  long total() {
    long total = 0;                              //@ total
    for (int i = 0; i < points.size(); i++) {    //@ total
      if (!struck.get(i)) total += points.get(i);
    }
    return total;                                //@ total
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class ScorePad {
  vector<int> points;                            //@ begin
  vector<bool> struck;                           //@ begin

  int standing(int i) {
    i--;                                         //@ find
    while (struck[i]) i--;                       //@ find
    return i;                                    //@ find
  }

 public:
  void add(int p) {
    points.push_back(p);                         //@ write
    struck.push_back(false);                     //@ write
  }
  void twice() {
    int i = standing(points.size());             //@ twice
    add(2 * points[i]);                          //@ twice
  }
  void both() {
    int i = standing(points.size()), h = standing(i);   //@ both
    add(points[i] + points[h]);                  //@ both
  }
  void undo() {
    struck[standing(points.size())] = true;      //@ undo
  }
  long long total() {
    long long total = 0;                         //@ total
    for (size_t i = 0; i < points.size(); i++) {   //@ total
      if (!struck[i]) total += points[i];
    }
    return total;                                //@ total
  }
};
`,
      },
    },
    {
      id: 'total-beside-each-entry',
      name: 'Write the total beside each entry',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n keys in total. Every key looks at one or two entries on top, whatever lies below. Two numbers are kept for each entry.',
      idea: [
        'All keys work at the end of the pad: the newest entry is the first to go. So the pad is a stack.',
        'Write beside each entry what the total is with it. That is the total beside the entry below plus the new points. Then `total` only reads what stands on top.',
        'When an entry goes, its total goes with it, and the one below is right again without any arithmetic.',
      ],
      right: 'Below an entry nothing changes as long as it lies on the stack, because only the top can be taken away. So the total beside it stays true for as long as it is there. And what lies on top after an `undo` is the entry from before, with the total from before.',
      use: 'When undoing cannot be calculated backwards, for the largest entry so far for example. Then store the result beside each entry in the same way.',
      views: { pad: { type: 'stack', label: 'entry | total with it' } },
      *steps({ calls }) {
        const pad = [], out = []
        const cells = () => pad.map(([p, t]) => `${p} | ${t}`), top = () => pad.at(-1)?.[1] ?? 0
        yield { at: 'begin', say: 'The pad is an empty stack. Each entry will carry the total up to itself.', vars: {}, pad: { cells: [] } }
        for (const [key, x] of calls) {
          if (key === 'total') {
            out.push(top())
            yield { at: 'total', say: pad.length ? `\`total\` only reads the top: ${top()}.` : '`total`: the stack is empty, so the answer is 0.', vars: { total: top() }, pad: { cells: cells(), tone: { good: pad.length ? [pad.length - 1] : [] } } }
            continue
          }
          out.push(null)
          if (key === 'undo') {
            const shown = cells(), [p] = pad.pop()
            yield { at: 'undo', say: `\`undo\` takes the ${p} off, and its total with it. ${pad.length ? `On top lies ${pad.at(-1)[0]} again, with ${top()}.` : 'The pad is empty again.'}`, vars: {}, pad: { cells: shown, tone: { bad: [pad.length], ...(pad.length ? { now: [pad.length - 1] } : {}) } } }
            continue
          }
          const a = pad.at(-1)?.[0], b = pad.at(-2)?.[0], value = key === 'add' ? x : key === 'twice' ? 2 * a : a + b, before = top()
          pad.push([value, before + value])
          const n = pad.length, how = key === 'add' ? `\`add\` lays ${x} on top.` : key === 'twice' ? `\`twice\` sees the ${a} on top and lays ${value} on it.` : `\`both\` sees ${b} and ${a} on top and lays ${value} on them.`
          yield { at: key === 'add' ? 'write' : [key, 'write'], say: `${how} Its total: ${before} + ${signed(value)} = ${before + value}.`, vars: {}, pad: { cells: cells(), tone: { now: [n - 1], pair: key === 'add' ? [] : key === 'twice' ? [n - 2] : [n - 3, n - 2] } } }
        }
        yield { at: [], say: `No key had to look deeper than two entries. ${pad.length ? `${entries(pad.length)[0].toUpperCase()}${entries(pad.length).slice(1)} ${pad.length === 1 ? 'is' : 'are'} left.` : 'Nothing is left.'}`, vars: {}, pad: { cells: cells() } }
        return out
      },
      code: {
        python: `
class ScorePad:
    def __init__(self):
        self.pad = []                            #@ begin

    def add(self, points):
        self.pad.append((points, self.total() + points))   #@ write

    def twice(self):
        self.add(2 * self.pad[-1][0])            #@ twice

    def both(self):
        self.add(self.pad[-1][0] + self.pad[-2][0])   #@ both

    def undo(self):
        self.pad.pop()                           #@ undo

    def total(self):
        return self.pad[-1][1] if self.pad else 0   #@ total
`,
        js: `
class ScorePad {
  constructor() {
    this.pad = [];                               //@ begin
  }
  add(points) {
    this.pad.push({ points, total: this.total() + points });   //@ write
  }
  twice() {
    this.add(2 * this.pad.at(-1).points);        //@ twice
  }
  both() {
    this.add(this.pad.at(-1).points + this.pad.at(-2).points);   //@ both
  }
  undo() {
    this.pad.pop();                              //@ undo
  }
  total() {
    return this.pad.length ? this.pad.at(-1).total : 0;   //@ total
  }
}
`,
        java: `
import java.util.*;

class ScorePad {
  private final List<long[]> pad = new ArrayList<>();   //@ begin

  private int points(int back) {
    return (int) pad.get(pad.size() - back)[0];
  }

  void add(int points) {
    pad.add(new long[]{points, total() + points});   //@ write
  }

  void twice() {
    add(2 * points(1));                          //@ twice
  }

  void both() {
    add(points(1) + points(2));                  //@ both
  }

  void undo() {
    pad.remove(pad.size() - 1);                  //@ undo
  }

  long total() {
    return pad.isEmpty() ? 0 : pad.get(pad.size() - 1)[1];   //@ total
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class ScorePad {
  vector<pair<int, long long>> pad;              //@ begin

 public:
  void add(int points) {
    pad.push_back({points, total() + points});   //@ write
  }
  void twice() {
    add(2 * pad.back().first);                   //@ twice
  }
  void both() {
    add(pad.back().first + pad[pad.size() - 2].first);   //@ both
  }
  void undo() {
    pad.pop_back();                              //@ undo
  }
  long long total() {
    return pad.empty() ? 0 : pad.back().second;  //@ total
  }
};
`,
      },
    },
    {
      id: 'one-running-total',
      name: 'Keep a stack and one running total',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n keys in total. Each key puts one entry on the stack or takes one off, and changes the total by the same number.',
      idea: [
        'The entries lie on a stack, the newest on top. Beside it there is one single number, the sum of everything on the stack.',
        'A new entry is added to the sum. An entry that is taken back is subtracted from it. So the sum is always ready, and `total` has nothing to do.',
      ],
      right: 'At the beginning the stack is empty and the sum is 0, so they fit. Each key changes the stack by one entry and the sum by the same entry, up or down. So they fit after every key, and whole numbers never round anything away.',
      use: 'The shortest way here. It needs a result that can be taken back by calculating, as a sum can.',
      views: { pad: { type: 'stack', label: 'entries on the pad' } },
      *steps({ calls }) {
        const pad = [], out = []
        let sum = 0
        yield { at: 'begin', say: 'The pad is an empty stack, and the sum is 0.', vars: { sum }, pad: { cells: [] } }
        for (const [key, x] of calls) {
          if (key === 'total') {
            out.push(sum)
            yield { at: 'total', say: `\`total\` returns the sum as it is: ${sum}. Nobody has to look at the pad.`, vars: { sum }, pad: { cells: pad, tone: { good: pad.map((_, i) => i) } } }
            continue
          }
          out.push(null)
          const before = sum
          if (key === 'undo') {
            const shown = [...pad], p = pad.pop()
            sum -= p
            yield { at: 'undo', say: `\`undo\` takes the ${p} off the pad and out of the sum: ${before} − ${signed(p)} = ${sum}.`, vars: { sum }, pad: { cells: shown, tone: { bad: [pad.length] } } }
            continue
          }
          const a = pad.at(-1), b = pad.at(-2), value = key === 'add' ? x : key === 'twice' ? 2 * a : a + b, n = pad.push(value)
          sum += value
          yield { at: key === 'add' ? 'write' : [key, 'write'], say: `${key === 'add' ? `\`add\`: ${x} goes on top` : key === 'twice' ? `\`twice\`: on top lies ${a}, so ${value} goes on it` : `\`both\`: on top lie ${b} and ${a}, so ${value} goes on them`}, and into the sum: ${before} + ${signed(value)} = ${sum}.`, vars: { sum }, pad: { cells: pad, tone: { now: [n - 1], pair: key === 'add' ? [] : key === 'twice' ? [n - 2] : [n - 3, n - 2] } } }
        }
        yield { at: [], say: 'Each key moved one entry at most. Pad and sum fit together all the time.', vars: { sum }, pad: { cells: pad } }
        return out
      },
      code: {
        python: `
class ScorePad:
    def __init__(self):
        self.pad = []                            #@ begin
        self.sum = 0                             #@ begin

    def add(self, points):
        self.pad.append(points)                  #@ write
        self.sum += points                       #@ write

    def twice(self):
        self.add(2 * self.pad[-1])               #@ twice

    def both(self):
        self.add(self.pad[-1] + self.pad[-2])    #@ both

    def undo(self):
        self.sum -= self.pad.pop()               #@ undo

    def total(self):
        return self.sum                          #@ total
`,
        js: `
class ScorePad {
  constructor() {
    this.pad = [];                               //@ begin
    this.sum = 0;                                //@ begin
  }
  add(points) {
    this.pad.push(points);                       //@ write
    this.sum += points;                          //@ write
  }
  twice() {
    this.add(2 * this.pad.at(-1));               //@ twice
  }
  both() {
    this.add(this.pad.at(-1) + this.pad.at(-2));   //@ both
  }
  undo() {
    this.sum -= this.pad.pop();                  //@ undo
  }
  total() {
    return this.sum;                             //@ total
  }
}
`,
        java: `
import java.util.*;

class ScorePad {
  private final List<Integer> pad = new ArrayList<>();   //@ begin
  private long sum = 0;                          //@ begin

  private int last(int back) {
    return pad.get(pad.size() - back);
  }

  void add(int points) {
    pad.add(points);                             //@ write
    sum += points;                               //@ write
  }

  void twice() {
    add(2 * last(1));                            //@ twice
  }

  void both() {
    add(last(1) + last(2));                      //@ both
  }

  void undo() {
    sum -= pad.remove(pad.size() - 1);           //@ undo
  }

  long total() {
    return sum;                                  //@ total
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class ScorePad {
  vector<int> pad;                               //@ begin
  long long sum = 0;                             //@ begin

 public:
  void add(int points) {
    pad.push_back(points);                       //@ write
    sum += points;                               //@ write
  }
  void twice() {
    add(2 * pad.back());                         //@ twice
  }
  void both() {
    add(pad.back() + pad[pad.size() - 2]);       //@ both
  }
  void undo() {
    sum -= pad.back();                           //@ undo
    pad.pop_back();                              //@ undo
  }
  long long total() {
    return sum;                                  //@ total
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Doubles an entry that was taken back',
      js: `
class ScorePad {
  constructor() { this.pad = []; this.last = 0; this.before = 0; this.sum = 0; }
  add(points) {
    this.pad.push(points);
    this.sum += points;
    this.before = this.last;
    this.last = points;
  }
  twice() { this.add(2 * this.last); }
  both() { this.add(this.last + this.before); }
  undo() { this.sum -= this.pad.pop(); }
  total() { return this.sum; }
}
`,
    },
    {
      name: 'Takes the last two away when it adds them',
      js: `
class ScorePad {
  constructor() { this.pad = []; this.sum = 0; }
  add(points) { this.pad.push(points); this.sum += points; }
  twice() { this.add(2 * this.pad.at(-1)); }
  both() {
    const a = this.pad.pop(), b = this.pad.pop();
    this.sum -= a + b;
    this.add(a + b);
  }
  undo() { if (this.pad.length) this.sum -= this.pad.pop(); }
  total() { return this.sum; }
}
`,
    },
    {
      name: 'Writes the doubled entry over the old one',
      js: `
class ScorePad {
  constructor() { this.pad = []; }
  add(points) { this.pad.push(points); }
  twice() { this.pad[this.pad.length - 1] *= 2; }
  both() { this.pad.push(this.pad.at(-1) + (this.pad.at(-2) ?? 0)); }
  undo() { this.pad.pop(); }
  total() { return this.pad.reduce((a, b) => a + b, 0); }
}
`,
    },
    {
      name: 'Can go back one step only',
      js: `
class ScorePad {
  constructor() { this.pad = []; this.old = []; }
  write(points) { this.old = [...this.pad]; this.pad.push(points); }
  add(points) { this.write(points); }
  twice() { this.write(2 * this.pad.at(-1)); }
  both() { this.write(this.pad.at(-1) + this.pad.at(-2)); }
  undo() { this.pad = [...this.old]; }
  total() { return this.pad.reduce((a, b) => a + b, 0); }
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      why: 'Only sums beyond 2,147,483,647 show it, and the small random inputs stay far below that.',
      js: `
class ScorePad {
  constructor() { this.pad = []; this.sum = 0; }
  add(points) { this.pad.push(points); this.sum = (this.sum + points) | 0; }
  twice() { this.add(2 * this.pad.at(-1)); }
  both() { this.add(this.pad.at(-1) + this.pad.at(-2)); }
  undo() { this.sum = (this.sum - this.pad.pop()) | 0; }
  total() { return this.sum; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the last entry in a variable', text: 'A variable for the last entry is right until somebody presses `undo`. Then it has to hold the entry from before, and after the next `undo` the one before that. Only the stack knows them all.', wrong: 'Doubles an entry that was taken back', shows: { calls: [['add', 4], ['add', 9], ['undo'], ['twice'], ['total']] } },
    { title: 'Popping what should only be looked at', text: '`both` needs the top two entries, but it leaves them there. If you pop them to read them, put them back before the sum goes on top.', wrong: 'Takes the last two away when it adds them', shows: { calls: [['add', 5], ['add', 2], ['both'], ['total']] } },
    { title: 'Changing an entry instead of writing one', text: '`twice` writes a new entry. If it changes the old one, the total is too small, and one `undo` takes away more than it should.', wrong: 'Writes the doubled entry over the old one', shows: { calls: [['add', 5], ['twice'], ['total']] } },
    { title: 'A copy of the pad from one step ago', text: 'With one copy you can go back once. The second `undo` finds the same copy again and changes nothing. And a copy for each step would cost far too much memory.', wrong: 'Can go back one step only', shows: { calls: [['add', 1], ['add', 2], ['undo'], ['undo'], ['total']] } },
  ],
  questions: [
    { q: 'Why is a stack the right structure here?', a: 'Because the newest entry is always the first one that is taken back, and the other keys look at the newest entries too. Nobody ever needs something from the middle. That is exactly what a stack offers.' },
    { q: 'How would I add a redo key?', a: 'Put each entry that is taken back onto a second stack. Redo takes it from there and writes it again. As soon as a new entry is written in the normal way, the second stack is emptied.' },
    { q: 'Could I also take back a whole round at once?', a: 'Yes. Remember the height of the stack at the beginning of each round, on a stack of its own. To take the round back, pop entries until this height is reached again.' },
    { q: 'What if the points were decimal numbers?', a: 'Then adding and subtracting rounds a little each time, and the running total drifts away from the true sum. With the total written beside each entry a step back brings the old value exactly.' },
    { q: 'Does it matter which key wrote an entry?', a: 'No. On the pad there are only numbers. An entry from `twice` or `both` counts in the total, is used by the next key and is taken back like any other.' },
  ],
  related: ['work-out-a-postfix-row', 'undo-and-redo', 'stack-that-knows-its-minimum', 'remove-equal-neighbours'],
}
