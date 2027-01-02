const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n, call) => range(0, n).map((i) => call(i))
const note = (n, one = 'note') => (n === 1 ? `1 ${one}` : `${n} ${one}s`)

// The good way with one thing wrong in it
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class SharedNotebook {
  constructor(size) { this.lines = new Array(size).fill(0); this.size = size; this.front = 0; this.back = size; }
  write(who, number) {
    if (this.front === this.back) return false;
    if (who === 0) this.lines[this.front++] = number;
    else this.lines[--this.back] = number;
    return true;
  }
  erase(who) {
    if (who === 0) return this.front === 0 ? -1 : this.lines[--this.front];
    return this.back === this.size ? -1 : this.lines[this.back++];
  }
}
`)

export default {
  rank: 31005,
  title: 'Two stacks in one list',
  also: ['implement two stacks in an array', 'double stack', 'two stacks sharing one array'],
  level: 'easy',
  sections: ['stacks-and-queues', 'arrays'],
  parts: { design: 'special-stacks-and-queues' },
  tags: ['design', 'stack', 'two pointers'],
  topics: ['stacks', 'arrays'],
  about: 'Two sisters write into one notebook, and each rubs out only her own latest note. Nobody may run out of lines too early.',

  task: [
    'Two sisters, number 0 and number 1, share a notebook with `size` lines. One note is a single number and needs one line. Build the class `SharedNotebook(size)` on top of one list with `size` places. At first the notebook is empty.',
    '`write(who, number)` writes down a note of sister `who`. The answer is `true`. Only if not a single line of the notebook is free, nothing is written and the answer is `false`.',
    '`erase(who)` rubs out the latest note of sister `who` that is still there and returns its number. Its line is free again. If this sister has no notes, the answer is `-1`, and nothing changes.',
  ],
  call: {
    kind: 'class',
    name: 'SharedNotebook',
    takes: {
      size: { type: 'int', label: 'Lines in the notebook', min: 1, max: 200000, most: 10 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 200000, most: 14 },
    },
    does: { write: { takes: { who: 'int', number: 'int' }, gives: 'bool' }, erase: { takes: { who: 'int' }, gives: 'int' } },
    valid: ({ calls }) => (calls.every(([, who]) => who === 0 || who === 1) ? undefined : 'A sister is 0 or 1.'),
  },
  examples: [
    { in: { size: 4, calls: [['write', 0, 7], ['write', 1, 5], ['write', 0, 3], ['write', 0, 9], ['write', 1, 8], ['erase', 0], ['write', 1, 8], ['erase', 1], ['erase', 1], ['erase', 1]] }, out: [true, true, true, true, false, 9, true, 8, 5, -1], why: 'Sister 0 may use three of the four lines, because sister 1 needs only one. Then all lines are full, and the 8 has to wait until the 9 is rubbed out. At the end sister 1 has no notes left.' },
    { in: { size: 2, calls: [['erase', 0], ['write', 0, 0], ['erase', 1], ['write', 0, 6], ['write', 0, 4], ['erase', 0], ['erase', 0]] }, out: [-1, true, -1, true, false, 6, 0], why: 'An empty stack has nothing to rub out, also when the other sister has notes. The number 0 is a note like any other.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'If each one walks over 100,000 notes of the other sister, that makes 10 billion steps.' },
    { is: '1 to 200,000 lines', so: 'A second list would be easy, but together they may not hold more than `size` notes, and you have only one.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'So -1 is never a note. It can only mean that there was nothing to rub out.' },
  ],
  hints: [
    'If each sister gets one half of the lines, one of them can run out of room while the other half is empty. Where could the border be instead?',
    'A stack changes at one end only. The other end stays where it is, so it can lie at a place that never has to move.',
    'A list has two places with nothing behind them. Let one stack begin at the front and the other one at the back. When is the notebook full?',
  ],
  asks: {
    views: { zero: { type: 'stack', label: 'sister 0' }, one: { type: 'stack', label: 'sister 1' } },
    *steps() {
      const draw = (say, a, b, zero = {}, one = {}) => ({ say, zero: { cells: a, tone: zero }, one: { cells: b, tone: one } })
      yield draw('The notebook has 4 lines for both together. Nobody has written yet.', [], [])
      yield draw('Sister 0 writes the 7, sister 1 writes the 5. Two lines are left.', [7], [5], { good: [0] }, { good: [0] })
      yield draw('Sister 0 writes two more. She has three of the four lines, and that is allowed.', [7, 3, 9], [5], { good: [1, 2] })
      yield draw('Sister 1 wants to write the 8. All 4 lines are full, so the answer is false.', [7, 3, 9], [5], { bad: [0, 1, 2] }, { bad: [0] })
      yield draw('Sister 0 rubs out. Her latest note goes first, and that is the 9.', [7, 3], [5], { now: [1] })
      yield draw('Now one line is free, and the 8 finds room.', [7, 3], [5, 8], {}, { good: [1] })
      yield draw('Sister 1 rubs out the 8 and then the 5. A third time there is nothing, so the answer is -1.', [7, 3], [], {}, {})
    },
  },
  hidden: [
    { name: 'A single call', in: { size: 1, calls: [['write', 1, 4]] }, breaks: 'Giving the only line to sister 0 from the start. Sister 1 comes first here, and the line is free.', catches: ['Half of the lines for each sister', 'Says full while one line is free'] },
    { name: 'One line for both', in: { size: 1, calls: [['write', 1, 4], ['write', 0, 2], ['erase', 0], ['erase', 1], ['write', 0, 2], ['erase', 0]] }, breaks: 'Letting both write into the same line. The 2 has to be refused, and sister 0 has nothing to rub out yet.', catches: ['Writes one note too many', 'Rubs out the latest note of anybody'] },
    { name: 'Only sister 1 writes', in: { size: 5, calls: [...[11, 12, 13, 14, 15, 16].map((x) => ['write', 1, x]), ['erase', 1], ['erase', 1]] }, breaks: 'A border in the middle. Sister 0 writes nothing here, so all five lines belong to the other one.', catches: ['Half of the lines for each sister', 'Says full while one line is free', 'Writes one note too many'] },
    { name: 'The very last line', in: { size: 3, calls: [['write', 0, 31], ['write', 1, 32], ['write', 0, 33], ['erase', 1], ['erase', 0]] }, breaks: 'Saying full one line too early. Two notes stand in the notebook, and the third one still has a line.', catches: ['Says full while one line is free'] },
    { name: 'One more than there is room', in: { size: 2, calls: [['write', 0, 21], ['write', 1, 22], ['write', 0, 23], ['erase', 1], ['erase', 0]] }, breaks: 'Noticing one call too late that the two stacks have met. The 23 would be written over the 22 of the other sister.', catches: ['Writes one note too many'] },
    { name: 'Nothing to rub out', in: { size: 2, calls: [['erase', 0], ['erase', 1], ['write', 0, 1], ['write', 1, 2], ['write', 0, 3], ['write', 1, 4]] }, breaks: 'Moving the end of an empty stack. Two useless calls at the beginning must not make two more lines.', catches: ['Moves the end of an empty stack'] },
    { name: 'The other one wrote last', in: { size: 6, calls: [['write', 0, 41], ['write', 1, 42], ['write', 1, 43], ['erase', 0], ['erase', 0], ['erase', 1], ['erase', 1]] }, breaks: 'Rubbing out whatever was written last. Sister 0 has to get her own 41 and not the 43 of her sister.', catches: ['Rubs out the latest note of anybody'] },
    { name: 'Notes that are 0', in: { size: 4, calls: [['write', 0, 0], ['write', 1, 0], ['write', 1, 0], ['erase', 1], ['erase', 0], ['erase', 0], ['erase', 1], ['erase', 1]] }, breaks: 'Taking the number 0 for an empty line. Three notes are 0 here, and each one has to come back as 0.', catches: ['Takes a note 0 for an empty line'] },
    { name: 'Largest numbers, same line again', in: { size: 2, calls: [['write', 0, MOST], ['erase', 0], ['write', 1, 0], ['write', 1, MOST], ['erase', 1], ['write', 0, 999999999], ['erase', 0], ['erase', 1]] }, breaks: 'Numbers that stay behind in a line that was rubbed out. Both lines are used by both sisters here, one after the other.', catches: ['Half of the lines for each sister', 'Takes a note 0 for an empty line'] },
    { name: 'Largest size, nothing of her own', size: 200000, make: 'worst', want: ({ calls }) => calls.map(([verb]) => (verb === 'write' ? true : -1)), breaks: 'Searching for the last own note in a common row. Sister 0 has none, so 100,000 times all 100,000 notes are looked at.', catches: ['one-row-with-names'] },
    { name: 'Largest size, notes far below', size: 200000, make: (r, n) => { const a = n >> 2, b = n - 2 * a; return { size: a + b, calls: [...times(a, (i) => ['write', 0, i]), ...times(b, (i) => ['write', 1, MOST - i]), ...times(a, () => ['erase', 0])] } }, want: ({ size, calls }) => { const a = calls.length - size; return calls.map((c, i) => (i < size ? true : a - 1 - (i - size))) }, breaks: 'Searching for the last own note in a common row. The notes of sister 0 lie below 100,000 notes of the other one.', catches: ['one-row-with-names', 'Half of the lines for each sister', 'Rubs out the latest note of anybody'] },
    { name: 'Largest size, all lines for one', size: 200000, make: (r, n) => ({ size: n, calls: times(n, (i) => ['write', 1, i]) }), breaks: 'A border in the middle. One sister fills the whole notebook, and every one of the 200,000 lines is hers.', catches: ['Half of the lines for each sister', 'Says full while one line is free'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'A border that is wrong by one line. The notebook is full and has room again thousands of times.', catches: ['Half of the lines for each sister', 'Says full while one line is free', 'Writes one note too many', 'Moves the end of an empty stack', 'Rubs out the latest note of anybody'] },
  ],
  random(r, n = r.int(3, 12)) {
    const small = n <= 12
    return { size: small ? r.int(1, 5) : 60, calls: r.list(n, () => (r.chance(small ? 0.62 : 0.51) ? ['write', r.int(0, 1), r.int(0, small ? 9 : MOST)] : ['erase', r.int(0, 1)])) }
  },
  worst: (n) => ({ size: Math.max(1, n >> 1), calls: times(n, (i) => (i < n >> 1 ? ['write', 1, i] : ['erase', 0])) }),

  approaches: [
    {
      id: 'one-row-with-names',
      name: 'Write a name to every note',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. Writing takes one step, but rubbing out walks back over all later notes of the other sister. With 100,000 of them and 100,000 calls that is 10 billion steps.',
      idea: [
        'Both sisters write into the same row, one line after the other, and put their number 0 or 1 next to the note.',
        'To rub out, walk back from the last note until you meet one of this sister. Take it out and close the gap, so that the free lines are all at the end.',
        'The notebook is full when the row is as long as it has lines.',
      ],
      right: 'The row keeps the order in which the notes were written. So the first own note on the way back is the latest one of this sister. Closing the gap does not change the order of the others, and no line is ever lost in the middle.',
      use: 'For a few notes, or when the order of both stacks together matters as well.',
      views: { notes: { type: 'row', label: 'notes in the order of writing' }, names: { type: 'row', label: 'written by sister', index: false } },
      *steps({ size, calls }) {
        const notes = [], out = []
        const draw = (at, say, tone = {}, cells = notes) => ({ at, say, vars: {}, notes: { cells: cells.map((x) => x[1]), tone }, names: { cells: cells.map((x) => x[0]), tone } })
        yield draw('begin', `The row is empty. It may hold ${note(size)} in all.`)
        for (const [verb, who, number] of calls) {
          if (verb === 'write') {
            const full = notes.length === size
            out.push(!full)
            if (full) { yield draw(['full', 'refuse'], `Sister ${who} wants to write ${number}, but ${size === 1 ? 'the only line is' : `all ${size} lines are`} full. False.`, { bad: range(0, size) }); continue }
            notes.push([who, number])
            yield draw(['full', 'write'], `Sister ${who} writes ${number} at the end of the row, with her name.`, { good: [notes.length - 1] })
            continue
          }
          let i = notes.length - 1
          while (i >= 0 && notes[i][0] !== who) i--
          const before = [...notes], over = range(i + 1, notes.length)
          if (i < 0) { out.push(-1); yield draw([...(notes.length ? ['back'] : []), 'none'], `Sister ${who} rubs out: ${notes.length ? 'no note in the whole row is hers' : 'the row is empty'}. The answer is -1.`, { gone: over }); continue }
          out.push(notes[i][1])
          notes.splice(i, 1)
          yield draw(['back', 'take'], `Sister ${who} rubs out: ${over.length ? `walk back over ${note(over.length)} of her sister` : 'the last note is hers'}, take the ${before[i][1]}${over.length ? ' and close the gap' : ''}.`, { now: [i], gone: over }, before)
        }
        yield draw([], `All calls are answered. ${notes.length ? `${note(notes.length)} ${notes.length === 1 ? 'is' : 'are'} left in the row.` : 'The row is empty again.'}`)
        return out
      },
      code: {
        python: `
class SharedNotebook:
    def __init__(self, size):
        self.size = size                         #@ begin
        self.notes = []                          #@ begin

    def write(self, who, number):
        if len(self.notes) == self.size:         #@ full
            return False                         #@ refuse
        self.notes.append((who, number))         #@ write
        return True                              #@ write

    def erase(self, who):
        i = len(self.notes) - 1
        while i >= 0 and self.notes[i][0] != who:   #@ back
            i -= 1                               #@ back
        if i < 0:
            return -1                            #@ none
        return self.notes.pop(i)[1]              #@ take
`,
        js: `
class SharedNotebook {
  constructor(size) {
    this.size = size;                            //@ begin
    this.notes = [];                             //@ begin
  }
  write(who, number) {
    if (this.notes.length === this.size) return false;   //@ full refuse
    this.notes.push({ who, number });            //@ write
    return true;                                 //@ write
  }
  erase(who) {
    let i = this.notes.length - 1;
    while (i >= 0 && this.notes[i].who !== who) i--;   //@ back
    if (i < 0) return -1;                        //@ none
    return this.notes.splice(i, 1)[0].number;    //@ take
  }
}
`,
        java: `
import java.util.*;

class SharedNotebook {
  private final int size;
  private final List<int[]> notes = new ArrayList<>();   //@ begin

  SharedNotebook(int size) {
    this.size = size;                            //@ begin
  }

  boolean write(int who, int number) {
    if (notes.size() == size) return false;      //@ full refuse
    notes.add(new int[] {who, number});          //@ write
    return true;                                 //@ write
  }

  int erase(int who) {
    int i = notes.size() - 1;
    while (i >= 0 && notes.get(i)[0] != who) i--;   //@ back
    if (i < 0) return -1;                        //@ none
    return notes.remove(i)[1];                   //@ take
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class SharedNotebook {
  int size;
  vector<pair<int, int>> notes;                  //@ begin

 public:
  SharedNotebook(int size) : size(size) {}       //@ begin

  bool write(int who, int number) {
    if ((int)notes.size() == size) return false;   //@ full refuse
    notes.push_back({who, number});              //@ write
    return true;                                 //@ write
  }

  int erase(int who) {
    int i = (int)notes.size() - 1;
    while (i >= 0 && notes[i].first != who) i--;   //@ back
    if (i < 0) return -1;                        //@ none
    int number = notes[i].second;                //@ take
    notes.erase(notes.begin() + i);              //@ take
    return number;                               //@ take
  }
};
`,
      },
    },
    {
      id: 'from-both-ends',
      name: 'Begin at both ends of the list',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in a notebook of up to n lines. Each call compares two numbers, moves one of them by 1 and touches one line.',
      idea: [
        'Many a school notebook is used like this: lessons from the front, and turned round, private notes from the back.',
        'Sister 0 begins at the first line and goes on to the right. Sister 1 begins at the last line and goes on to the left. So both stacks grow towards each other, and the free lines are always in one piece between them.',
        '`front` is the first line behind the notes of sister 0, `back` the first line of sister 1. When the two are equal, nothing is left between them.',
      ],
      right: 'All lines before `front` belong to sister 0, all from `back` on to sister 1, and every line between is free. So the notebook is full exactly when `front` and `back` are equal, no matter how the lines are shared out. A stack changes only at its inner end, so no note ever has to move.',
      use: 'For two stacks that share a fixed room, such as the calls and the data of a program in old computers. It saves you from guessing how much each one needs.',
      views: { lines: { type: 'row', label: 'lines of the notebook' } },
      *steps({ size, calls }) {
        const lines = Array(size).fill(''), out = []
        let front = 0, back = size
        const draw = (at, say, tone = {}) => ({ at, say, vars: { front, back }, lines: { cells: lines, tone: { ...tone }, span: { ...(front ? { 'sister 0': [0, front - 1] } : {}), ...(back < size ? { 'sister 1': [back, size - 1] } : {}) } } })
        yield draw('begin', `All ${note(size, 'line')} are free. Sister 0 will begin on the left, sister 1 on the right.`)
        for (const [verb, who, number] of calls) {
          if (verb === 'write') {
            const full = front === back
            out.push(!full)
            if (full) { yield draw(['full', 'refuse'], `Sister ${who} wants to write ${number}. \`front\` and \`back\` are both ${front}, so no line lies between them. False.`, { bad: range(0, size) }); continue }
            const i = who === 0 ? front++ : --back
            lines[i] = number
            yield draw(['full', who === 0 ? 'left' : 'right'], `Sister ${who} writes ${number} into ${who === 0 ? 'the first free line from the left' : 'the last free line, from the right'}. ${back - front ? `Still free: ${back - front}.` : 'Now the stacks touch.'}`, { good: [i] })
            continue
          }
          if (who === 0 ? front === 0 : back === size) { out.push(-1); yield draw(who === 0 ? 'noneLeft' : 'noneRight', `Sister ${who} rubs out: \`${who === 0 ? 'front' : 'back'}\` stands where it began, so she has no notes. The answer is -1.`); continue }
          const i = who === 0 ? --front : back++, was = lines[i]
          lines[i] = ''
          out.push(was)
          yield draw(who === 0 ? 'offLeft' : 'offRight', `Sister ${who} rubs out her latest note, the ${was}. \`${who === 0 ? 'front' : 'back'}\` moves back by one, and the line is free.`, { now: [i] })
        }
        yield draw([], 'All calls are answered. No note was ever moved, only the two inner ends went to and fro.')
        return out
      },
      code: {
        python: `
class SharedNotebook:
    def __init__(self, size):
        self.lines = [0] * size                  #@ begin
        self.front = 0                           #@ begin
        self.back = size                         #@ begin

    def write(self, who, number):
        if self.front == self.back:              #@ full
            return False                         #@ refuse
        if who == 0:
            self.lines[self.front] = number      #@ left
            self.front += 1                      #@ left
        else:
            self.back -= 1                       #@ right
            self.lines[self.back] = number       #@ right
        return True

    def erase(self, who):
        if who == 0:
            if self.front == 0:                  #@ noneLeft
                return -1                        #@ noneLeft
            self.front -= 1                      #@ offLeft
            return self.lines[self.front]        #@ offLeft
        if self.back == len(self.lines):         #@ noneRight
            return -1                            #@ noneRight
        self.back += 1                           #@ offRight
        return self.lines[self.back - 1]         #@ offRight
`,
        js: `
class SharedNotebook {
  constructor(size) {
    this.lines = new Array(size).fill(0);        //@ begin
    this.front = 0;                              //@ begin
    this.back = size;                            //@ begin
  }
  write(who, number) {
    if (this.front === this.back) return false;   //@ full refuse
    if (who === 0) this.lines[this.front++] = number;   //@ left
    else this.lines[--this.back] = number;       //@ right
    return true;
  }
  erase(who) {
    if (who === 0) {
      if (this.front === 0) return -1;           //@ noneLeft
      return this.lines[--this.front];           //@ offLeft
    }
    if (this.back === this.lines.length) return -1;   //@ noneRight
    return this.lines[this.back++];              //@ offRight
  }
}
`,
        java: `
class SharedNotebook {
  private final int[] lines;
  private int front = 0;                         //@ begin
  private int back;

  SharedNotebook(int size) {
    lines = new int[size];                       //@ begin
    back = size;                                 //@ begin
  }

  boolean write(int who, int number) {
    if (front == back) return false;             //@ full refuse
    if (who == 0) lines[front++] = number;       //@ left
    else lines[--back] = number;                 //@ right
    return true;
  }

  int erase(int who) {
    if (who == 0) {
      if (front == 0) return -1;                 //@ noneLeft
      return lines[--front];                     //@ offLeft
    }
    if (back == lines.length) return -1;         //@ noneRight
    return lines[back++];                        //@ offRight
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class SharedNotebook {
  vector<int> lines;
  int front = 0;                                 //@ begin
  int back;

 public:
  SharedNotebook(int size) : lines(size), back(size) {}   //@ begin

  bool write(int who, int number) {
    if (front == back) return false;             //@ full refuse
    if (who == 0) lines[front++] = number;       //@ left
    else lines[--back] = number;                 //@ right
    return true;
  }

  int erase(int who) {
    if (who == 0) {
      if (front == 0) return -1;                 //@ noneLeft
      return lines[--front];                     //@ offLeft
    }
    if (back == (int)lines.size()) return -1;    //@ noneRight
    return lines[back++];                        //@ offRight
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Half of the lines for each sister',
      js: `
class SharedNotebook {
  constructor(size) { this.half = Math.ceil(size / 2); this.size = size; this.stacks = [[], []]; }
  write(who, number) {
    const room = who === 0 ? this.half : this.size - this.half;
    if (this.stacks[who].length === room) return false;
    this.stacks[who].push(number);
    return true;
  }
  erase(who) { return this.stacks[who].length ? this.stacks[who].pop() : -1; }
}
`,
    },
    { name: 'Says full while one line is free', js: flaw(['this.front === this.back', 'this.front + 1 >= this.back']) },
    { name: 'Writes one note too many', js: flaw(['this.front === this.back', 'this.front > this.back']) },
    {
      name: 'Moves the end of an empty stack',
      js: flaw(['return this.front === 0 ? -1 : this.lines[--this.front];', '{ this.front--; return this.front < 0 ? -1 : this.lines[this.front]; }'], ['return this.back === this.size ? -1 : this.lines[this.back++];', 'this.back++; return this.back > this.size ? -1 : this.lines[this.back - 1];']),
    },
    {
      name: 'Rubs out the latest note of anybody',
      js: `
class SharedNotebook {
  constructor(size) { this.size = size; this.notes = []; }
  write(who, number) {
    if (this.notes.length === this.size) return false;
    this.notes.push(number);
    return true;
  }
  erase() { return this.notes.length ? this.notes.pop() : -1; }
}
`,
    },
    { name: 'Takes a note 0 for an empty line', js: flaw(['this.lines[--this.front]', '(this.lines[--this.front] || -1)'], ['this.lines[this.back++]', '(this.lines[this.back++] || -1)']) },
  ],
  mistakes: [
    { title: 'A border in the middle', text: 'Two halves are quickly written, but then one sister is told that the notebook is full while the other half is empty. The border has to be where the two stacks meet, and that place changes.', wrong: 'Half of the lines for each sister', shows: { size: 3, calls: [['write', 1, 6], ['write', 1, 2]] } },
    { title: 'Full one line too early', text: '`front` is the next free line and `back` is a line that is used. As long as they differ, a line is free. Whoever lets `front` point at the last note needs another test, and that is where this slip comes from.', wrong: 'Says full while one line is free', shows: { size: 3, calls: [['write', 0, 1], ['write', 0, 2], ['write', 1, 3]] } },
    { title: 'Full one line too late', text: 'With `front > back` as the test, one more note goes in when both have met. It lands on a line of the other sister, and her note is lost without a word.', wrong: 'Writes one note too many', shows: { size: 1, calls: [['write', 1, 8], ['write', 0, 5], ['erase', 1]] } },
    { title: 'An empty stack that goes on', text: 'Returning -1 is not enough. If `front` still moves from 0 to -1, the list has won a line that does not exist, and the notebook is full one note too late.', wrong: 'Moves the end of an empty stack', shows: { size: 1, calls: [['erase', 0], ['write', 0, 3], ['write', 1, 4]] } },
  ],
  questions: [
    { q: 'Does a line have to be cleared when a note is rubbed out?', a: 'No. Whatever lies between `front` and `back` counts as free, and the next note is written over it. In a language with objects it is still a good habit to clear it, so that the memory of the object can be given back.' },
    { q: 'How would three stacks share one list?', a: 'A list has only two ends, so a third stack in the middle would have to be moved now and then. The usual way out is a second list of links: each line knows the line below it in its own stack, and all free lines form a stack of their own. Then every line can belong to anybody.' },
    { q: 'Could both stacks begin in the middle and grow outwards?', a: 'Then one of them reaches its end of the list while the other side still has room. Only when they grow towards each other is all the free room in one piece that both can use.' },
    { q: 'Where is this used?', a: 'Small computers keep the running functions of a program at one end of the memory and its data at the other. Nobody has to say beforehand how much each needs. When the two meet, the memory is full.' },
  ],
  related: ['queue-in-a-ring', 'queue-from-two-stacks', 'stack-that-knows-its-minimum', 'lockers-in-three-sizes'],
}
