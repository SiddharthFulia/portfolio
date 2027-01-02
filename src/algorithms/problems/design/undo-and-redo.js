const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const shown = (v) => (v < 0 ? 'none' : v)

/** Changes side by side as a table, the newest on the right. */
const table = (changes, tone = {}) => ({
  rows: [changes.map((x) => x.cell), changes.map((x) => shown(x.old)), changes.map((x) => x.value)],
  left: ['cell', 'before', 'after'],
  tone: Object.fromEntries(Object.entries(tone).map(([k, cols]) => [k, cols.flatMap((c) => [[0, c], [1, c], [2, c]])])),
})

export default {
  rank: 435,
  title: 'Undo and redo',
  known: ['command pattern', 'two stacks'],
  also: ['design undo redo', 'text editor history', 'undo stack'],
  level: 'medium',
  sections: ['stacks-and-queues'],
  tags: ['design', 'stack', 'hash map'],
  topics: ['stacks', 'hash-tables'],
  about: 'Write numbers into a table, take the changes back one by one, and bring them back again when you went too far.',

  task: [
    'A table has numbered cells, and at first all of them are empty. Build a class `Sheet` for it. `write(cell, value)` puts a value into a cell, whatever stood there before. `read(cell)` returns the value, or -1 if the cell is empty.',
    '`undo()` takes back the last write that still counts, so the cell holds again what it held before. `redo()` repeats the write that was taken back last. Both return `true`, or `false` if there is nothing to take back or to repeat.',
    'After a new `write` nothing can be repeated any more. Writing the value that is there already is a change like any other.',
  ],
  call: {
    kind: 'class',
    name: 'Sheet',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 20000, most: 14 } },
    does: { write: { takes: { cell: 'int', value: 'int' } }, read: { takes: { cell: 'int' }, gives: 'int' }, undo: { gives: 'bool' }, redo: { gives: 'bool' } },
  },
  examples: [
    { in: { calls: [['write', 3, 40], ['write', 7, 15], ['write', 3, 60], ['read', 3], ['undo'], ['read', 3], ['undo'], ['read', 7], ['redo'], ['read', 7], ['write', 3, 25], ['redo'], ['read', 3]] }, out: [null, null, null, 60, true, 40, true, -1, true, 15, null, false, 25], why: 'The first undo brings back the 40, the second one empties cell 7 again. The redo repeats the 15. After the 25 is written, the 60 can no longer be repeated.' },
    { in: { calls: [['undo'], ['write', 1, 5], ['undo'], ['redo'], ['undo'], ['read', 1], ['undo'], ['redo'], ['redo']] }, out: [false, null, true, true, true, -1, false, true, false], why: 'A repeated write can be taken back again. The same change goes to and fro as often as you like.' },
  ],
  limits: [
    { is: 'Up to 20,000 calls', so: 'If 10,000 reads each search through 10,000 changes, that makes 100 million looks.' },
    { is: 'Cells and values from 0 to 1,000,000,000', so: 'A list with one place for each cell is not possible. And 0 is a real value, only -1 means empty.' },
  ],
  hints: [
    'What do you have to know about a write to take it back? The new value is not enough.',
    'Which write is taken back first, the oldest or the newest? Which structure hands out things in this order?',
    'A change that was taken back must not get lost. Where do you put it, and when may you throw it away?',
  ],
  asks: {
    views: { sheet: { type: 'map', label: 'table: cell and value' } },
    *steps() {
      const draw = (say, pairs, tone = {}, vars = {}) => ({ say, vars, sheet: { pairs, tone } })
      yield draw('Three writes came in: 40 into cell 3, 15 into cell 7, and then 60 into cell 3, over the 40.', [[3, 60], [7, 15]], { now: [3] })
      yield draw('undo takes back the last write. So cell 3 does not become empty, it holds the 40 again.', [[3, 40], [7, 15]], { good: [3] }, { answer: true })
      yield draw('The next undo takes back the 15. Cell 7 was empty before, so read 7 returns -1.', [[3, 40]], {}, { answer: -1 })
      yield draw('redo repeats what was taken back last: the 15 is in cell 7 again.', [[3, 40], [7, 15]], { good: [7] }, { answer: true })
      yield draw('Now 25 is written into cell 3. That is a new way to go on from here.', [[3, 25], [7, 15]], { now: [3] })
      yield draw('The 60 was taken back earlier, but it cannot be repeated now. redo returns false, and the 25 stays.', [[3, 25], [7, 15]], { kept: [3] }, { answer: false })
    },
  },
  hidden: [
    { name: 'Nothing was ever written', in: { calls: [['undo'], ['redo'], ['read', 4]] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'One write, taken back', in: { calls: [['write', 2, 9], ['undo'], ['read', 2], ['undo']] }, breaks: 'Code that leaves a 0 in a cell that was empty before.', catches: ['Leaves a 0 in a cell that was empty before'] },
    { name: 'A zero is a value', in: { calls: [['write', 2, 0], ['read', 2], ['write', 2, 8], ['undo'], ['read', 2], ['undo'], ['read', 2]] }, breaks: 'Code that empties the cell instead of bringing back the old value.', catches: ['Empties the cell instead of bringing back the old value', 'Leaves a 0 in a cell that was empty before'] },
    { name: 'The same value written twice', in: { calls: [['write', 5, 6], ['write', 5, 6], ['undo'], ['read', 5], ['undo'], ['read', 5]] }, breaks: 'Code that empties the cell instead of bringing back the old value, or that leaves a 0 in a cell that was empty before.', catches: ['Empties the cell instead of bringing back the old value', 'Leaves a 0 in a cell that was empty before'] },
    { name: 'All the way back and all the way forward', in: { calls: [['write', 1, 10], ['write', 1, 20], ['write', 1, 30], ['undo'], ['undo'], ['undo'], ['read', 1], ['redo'], ['redo'], ['redo'], ['read', 1]] }, breaks: 'Code that leaves a 0 in a cell that was empty before.', catches: ['Leaves a 0 in a cell that was empty before'] },
    { name: 'A new write after two undos', in: { calls: [['write', 1, 10], ['write', 2, 20], ['write', 3, 30], ['undo'], ['undo'], ['write', 4, 40], ['redo'], ['read', 2], ['undo'], ['read', 1]] }, breaks: 'Code that can still repeat after a new write.', catches: ['Can still repeat after a new write', 'Leaves a 0 in a cell that was empty before'] },
    { name: 'Back past a new write', in: { calls: [['write', 1, 10], ['write', 1, 20], ['undo'], ['write', 1, 30], ['undo'], ['read', 1], ['redo'], ['read', 1]] }, breaks: 'Code that empties the cell instead of bringing back the old value.', catches: ['Empties the cell instead of bringing back the old value'] },
    { name: 'Redo and undo in turn', in: { calls: [['write', 6, 1], ['write', 6, 2], ['undo'], ['redo'], ['undo'], ['undo'], ['read', 6], ['redo'], ['read', 6]] }, breaks: 'Code that cannot take back a repeated write.', catches: ['Leaves a 0 in a cell that was empty before', 'Cannot take back a repeated write'] },
    { name: 'Largest numbers', in: { calls: [['write', 1000000000, 1000000000], ['write', 0, 0], ['undo'], ['read', 1000000000], ['read', 0]] }, breaks: 'Code that leaves a 0 in a cell that was empty before.', catches: ['Leaves a 0 in a cell that was empty before'] },
    { name: 'Nothing to bring back', in: { calls: [['redo']] }, breaks: 'Code that brings back a change without looking whether there is one.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that can still repeat after a new write, or that cannot take back a repeated write.', catches: ['Can still repeat after a new write', 'Empties the cell instead of bringing back the old value', 'Leaves a 0 in a cell that was empty before', 'Cannot take back a repeated write'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.', near: ['one-list-of-all-changes: python'] },
  ],
  random(r, n = r.int(5, 13)) {
    const cells = n > 13 ? 200 : 3
    return { calls: r.list(n, () => {
      const verb = r.pick(['write', 'write', 'write', 'read', 'read', 'undo', 'undo', 'redo'])
      return verb === 'write' ? [verb, r.int(1, cells), r.int(0, n > 13 ? 10000 : 99)] : verb === 'read' ? [verb, r.int(1, cells)] : [verb]
    }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['write', i, i % 97] : i % 10 === 0 ? ['undo'] : i % 10 === 5 ? ['redo'] : ['read', i % 7])) }),

  approaches: [
    {
      id: 'one-list-of-all-changes',
      name: 'One list of changes, read from the end',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Undo and redo only move a number up or down. But each read may have to walk back through all changes until it finds its cell.',
      idea: [
        'Do not keep the table at all, only write down what was done: a list of changes, each with cell and value. A number `count` says how many of them are valid at the moment.',
        'Undo makes `count` one smaller, redo makes it one larger. A new write cuts off everything behind `count` and appends itself.',
        'What does a cell hold? What the last valid change of this cell says. So a read walks back from there until it meets the cell.',
      ],
      right: 'The first `count` changes are exactly the writes that count, in their order. The last of them for a cell has written over all earlier ones, so its value is what the cell holds. If there is none, the cell was never written, or all its writes were taken back. In both cases it is empty.',
      use: 'If changes are frequent and reads are rare. The list also keeps every write that still counts, in order, which many programs want anyway.',
      views: { list: { type: 'grid', label: 'changes, the pale ones were taken back' } },
      *steps({ calls }) {
        let list = [], count = 0
        const out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { count, ...vars }, list: { rows: [list.map((x) => x[0]), list.map((x) => x[1])], left: ['cell', 'value'], tone: Object.fromEntries(Object.entries({ gone: range(count, list.length), ...tone }).map(([k, cols]) => [k, cols.flatMap((c) => [[0, c], [1, c]])])) } })
        yield draw('begin', 'There is no table, only a list of the changes. To read a cell, we look for its last change that still counts.')
        for (const [verb, cell, value] of calls) {
          if (verb === 'write') {
            const lost = list.length - count
            list = [...list.slice(0, count), [cell, value]]
            count++
            out.push(null)
            yield draw(lost ? ['cut', 'write'] : 'write', `write ${cell} ${value}: ${lost ? `the ${lost === 1 ? 'change that was' : `${lost} changes that were`} taken back ${lost === 1 ? 'is' : 'are'} cut off. Then the new one is appended.` : 'append it to the list. All changes so far count.'}`, { good: [count - 1] })
          } else if (verb === 'read') {
            let i = count - 1
            for (; i >= 0 && list[i][0] !== cell; i--) yield draw('look', `read ${cell}: ${i === count - 1 ? 'begin at the last valid change. It' : 'the one before'} is about cell ${list[i][0]}. Go on to the left.`, { bad: [i] })
            out.push(i < 0 ? -1 : list[i][1])
            yield i < 0
              ? draw('none', `read ${cell}: no valid change is about cell ${cell}. So it is empty, and the answer is -1.`, {}, { answer: -1 })
              : draw('found', `read ${cell}: ${i === count - 1 ? 'the last valid change is about this cell' : 'here is the cell'}. The answer is ${list[i][1]}.${list.slice(0, i).some((x) => x[0] === cell) ? ` The older ${list.slice(0, i).findLast((x) => x[0] === cell)[1]} further left was written over.` : ' There is no need to look further.'}`, { good: [i] }, { answer: list[i][1] })
          } else {
            const can = verb === 'undo' ? count > 0 : count < list.length
            if (can && verb === 'undo') count--
            else if (can) count++
            out.push(can)
            yield draw(can ? [verb, verb === 'undo' ? 'back' : 'forth'] : [verb, `no-${verb}`], can ? `${verb}: ${verb === 'undo' ? `count goes down to ${count}. The change stays in the list, but it does not count any more.` : `count goes up to ${count}, and the next change is valid again.`}` : `${verb}: ${verb === 'undo' ? 'count is 0, so there is nothing to take back' : 'no change stands behind count, so there is nothing to repeat'}. The answer is false.`, can ? { [verb === 'undo' ? 'bad' : 'good']: [verb === 'undo' ? count : count - 1], ...(verb === 'undo' ? { gone: range(count + 1, list.length) } : {}) } : {}, { answer: can })
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class Sheet:
    def __init__(self):
        self.changes = []                        #@ begin
        self.count = 0                           #@ begin

    def write(self, cell, value):
        del self.changes[self.count:]            #@ cut
        self.changes.append((cell, value))       #@ write
        self.count += 1                          #@ write

    def read(self, cell):
        for i in range(self.count - 1, -1, -1):  #@ look
            if self.changes[i][0] == cell:       #@ look
                return self.changes[i][1]        #@ found
        return -1                                #@ none

    def undo(self):
        if self.count == 0:                      #@ undo
            return False                         #@ no-undo
        self.count -= 1                          #@ back
        return True

    def redo(self):
        if self.count == len(self.changes):      #@ redo
            return False                         #@ no-redo
        self.count += 1                          #@ forth
        return True
`,
        js: `
class Sheet {
  constructor() {
    this.changes = [];                           //@ begin
    this.count = 0;                              //@ begin
  }
  write(cell, value) {
    this.changes.length = this.count;            //@ cut
    this.changes.push({ cell, value });          //@ write
    this.count++;                                //@ write
  }
  read(cell) {
    for (let i = this.count - 1; i >= 0; i--) {  //@ look
      if (this.changes[i].cell === cell) {       //@ look
        return this.changes[i].value;            //@ found
      }
    }
    return -1;                                   //@ none
  }
  undo() {
    if (this.count === 0) return false;          //@ undo no-undo
    this.count--;                                //@ back
    return true;
  }
  redo() {
    if (this.count === this.changes.length) return false;   //@ redo no-redo
    this.count++;                                //@ forth
    return true;
  }
}
`,
        java: `
import java.util.*;

class Sheet {
  private final List<int[]> changes = new ArrayList<>();   //@ begin
  private int count = 0;                         //@ begin

  void write(int cell, int value) {
    changes.subList(count, changes.size()).clear();   //@ cut
    changes.add(new int[]{cell, value});         //@ write
    count++;                                     //@ write
  }

  int read(int cell) {
    for (int i = count - 1; i >= 0; i--) {       //@ look
      if (changes.get(i)[0] == cell) {           //@ look
        return changes.get(i)[1];                //@ found
      }
    }
    return -1;                                   //@ none
  }

  boolean undo() {
    if (count == 0) return false;                //@ undo no-undo
    count--;                                     //@ back
    return true;
  }

  boolean redo() {
    if (count == changes.size()) return false;   //@ redo no-redo
    count++;                                     //@ forth
    return true;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class Sheet {
  vector<pair<int, int>> changes;                //@ begin
  int count = 0;                                 //@ begin

 public:
  void write(int cell, int value) {
    changes.resize(count);                       //@ cut
    changes.push_back({cell, value});            //@ write
    count++;                                     //@ write
  }

  int read(int cell) {
    for (int i = count - 1; i >= 0; i--) {       //@ look
      if (changes[i].first == cell) {            //@ look
        return changes[i].second;                //@ found
      }
    }
    return -1;                                   //@ none
  }

  bool undo() {
    if (count == 0) return false;                //@ undo no-undo
    count--;                                     //@ back
    return true;
  }

  bool redo() {
    if (count == (int)changes.size()) return false;   //@ redo no-redo
    count++;                                     //@ forth
    return true;
  }
};
`,
      },
    },
    {
      id: 'two-stacks-of-changes',
      name: 'The table and two stacks of changes',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. A write, an undo and a redo each change one cell and move one note between two stacks. A read is one look into the map. Each note is thrown away at most once.',
      idea: [
        'Keep the table as it is now in a map, so that reading is one look. For taking back, write a note at each change: which cell, what was there before, and what is there after.',
        'The last change is taken back first, so put the notes on a stack, a pile where you only reach the top one. Undo takes the top note, writes the value `before` into the cell, and lays the note on a second stack.',
        'Redo takes the top note of the second stack, writes the value `after`, and lays the note back on the first. A new write clears the second stack, for its notes belong to a way that is no longer taken.',
      ],
      right: 'When a note lies on top of the first stack, the table is in the state right after this change: all later ones have been taken back. So `before` is the value that makes the change undone, and the table is then in the state right after the note below. With redo it is the same in the other direction. After a new write the notes on the second stack start from a state that is gone, therefore they have to go.',
      use: 'In editors, drawing programs and games. Only the differences are stored, so the history stays small even if the document is large.',
      views: { sheet: { type: 'map', label: 'table as it is now' }, done: { type: 'grid', label: 'can be undone, top on the right' }, undone: { type: 'grid', label: 'can be redone, top on the right' } },
      *steps({ calls }) {
        const sheet = new Map(), done = [], undone = [], out = []
        const read = (cell) => sheet.get(cell) ?? -1
        const put = (cell, value) => (value < 0 ? sheet.delete(cell) : sheet.set(cell, value))
        const top = (s) => [s.length - 1]
        const draw = (at, say, sheetTone = {}, doneTone = {}, undoneTone = {}, vars = {}) => ({ at, say, vars, sheet: { pairs: [...sheet].sort((a, b) => a[0] - b[0]), tone: Object.fromEntries(Object.entries(sheetTone).filter(([, [cell]]) => sheet.has(cell))) }, done: table(done, doneTone), undone: table(undone, undoneTone) })
        yield draw('begin', 'Three things are kept: the table, the changes that can be undone, and those that can be redone. All are empty.')
        for (const [verb, cell, value] of calls) {
          if (verb === 'write') {
            const old = read(cell), lost = undone.length
            done.push({ cell, old, value })
            put(cell, value)
            undone.length = 0
            out.push(null)
            yield draw(lost ? ['note', 'write', 'clear'] : ['note', 'write'], `write ${cell} ${value}: note that cell ${cell} ${old < 0 ? 'was empty' : `held ${old}`}, then write the ${value}.${lost ? ' What could be redone does not fit any more and is thrown away.' : ''}`, { good: [cell] }, { good: top(done) })
          } else if (verb === 'read') {
            out.push(read(cell))
            yield draw('read', `read ${cell}: one look into the table. ${read(cell) < 0 ? 'The cell is empty, so the answer is -1.' : `The answer is ${read(cell)}.`}`, { now: [cell] }, {}, {}, { answer: read(cell) })
          } else {
            const [from, to] = verb === 'undo' ? [done, undone] : [undone, done]
            if (!from.length) {
              out.push(false)
              yield draw(`no-${verb}`, `${verb}: the stack of changes that can be ${verb}ne is empty. The answer is false, and nothing changes.`, {}, {}, {}, { answer: false })
              continue
            }
            const change = from.pop()
            to.push(change)
            put(change.cell, verb === 'undo' ? change.old : change.value)
            out.push(true)
            yield draw(verb, verb === 'undo' ? `undo: the top note says that cell ${change.cell} ${change.old < 0 ? 'was empty' : `held ${change.old}`} before the ${change.value} came. ${change.old < 0 ? 'Empty it again' : `Write the ${change.old} back`}, and keep the note for redo.` : `redo: the top note says ${change.value} into cell ${change.cell}. Write it again, and lay the note back.`, { good: [change.cell] }, verb === 'redo' ? { good: top(done) } : {}, verb === 'undo' ? { good: top(undone) } : {}, { answer: true })
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class Sheet:
    def __init__(self):
        self.cells = {}                          #@ begin
        self.done = []                           #@ begin
        self.undone = []                         #@ begin

    def write(self, cell, value):
        self.done.append((cell, self.read(cell), value))   #@ note
        self.cells[cell] = value                 #@ write
        self.undone.clear()                      #@ clear

    def read(self, cell):
        return self.cells.get(cell, -1)          #@ read

    def undo(self):
        if not self.done:                        #@ no-undo
            return False                         #@ no-undo
        change = self.done.pop()                 #@ undo
        cell, before, after = change             #@ undo
        # -1 stands for empty here too
        self.cells[cell] = before                #@ undo
        self.undone.append(change)               #@ undo
        return True

    def redo(self):
        if not self.undone:                      #@ no-redo
            return False                         #@ no-redo
        change = self.undone.pop()               #@ redo
        cell, before, after = change             #@ redo
        self.cells[cell] = after                 #@ redo
        self.done.append(change)                 #@ redo
        return True
`,
        js: `
class Sheet {
  constructor() {
    this.cells = new Map();                      //@ begin
    this.done = [];                              //@ begin
    this.undone = [];                            //@ begin
  }
  write(cell, value) {
    this.done.push({ cell, before: this.read(cell), after: value });   //@ note
    this.cells.set(cell, value);                 //@ write
    this.undone = [];                            //@ clear
  }
  read(cell) {
    return this.cells.get(cell) ?? -1;           //@ read
  }
  undo() {
    if (!this.done.length) return false;         //@ no-undo
    const change = this.done.pop();              //@ undo
    // -1 stands for empty here too
    this.cells.set(change.cell, change.before);  //@ undo
    this.undone.push(change);                    //@ undo
    return true;
  }
  redo() {
    if (!this.undone.length) return false;       //@ no-redo
    const change = this.undone.pop();            //@ redo
    this.cells.set(change.cell, change.after);   //@ redo
    this.done.push(change);                      //@ redo
    return true;
  }
}
`,
        java: `
import java.util.*;

class Sheet {
  private final Map<Integer, Integer> cells = new HashMap<>();   //@ begin
  // Each change is { cell, before, after }.
  private final Deque<int[]> done = new ArrayDeque<>();     //@ begin
  private final Deque<int[]> undone = new ArrayDeque<>();   //@ begin

  void write(int cell, int value) {
    done.push(new int[]{cell, read(cell), value});   //@ note
    cells.put(cell, value);                      //@ write
    undone.clear();                              //@ clear
  }

  int read(int cell) {
    return cells.getOrDefault(cell, -1);         //@ read
  }

  boolean undo() {
    if (done.isEmpty()) return false;            //@ no-undo
    int[] change = done.pop();                   //@ undo
    // -1 stands for empty here too
    cells.put(change[0], change[1]);             //@ undo
    undone.push(change);                         //@ undo
    return true;
  }

  boolean redo() {
    if (undone.isEmpty()) return false;          //@ no-redo
    int[] change = undone.pop();                 //@ redo
    cells.put(change[0], change[2]);             //@ redo
    done.push(change);                           //@ redo
    return true;
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class Sheet {
  struct Change { int cell, before, after; };

  unordered_map<int, int> cells;                 //@ begin
  vector<Change> done, undone;                   //@ begin

 public:
  void write(int cell, int value) {
    done.push_back({cell, read(cell), value});   //@ note
    cells[cell] = value;                         //@ write
    undone.clear();                              //@ clear
  }

  int read(int cell) {
    auto found = cells.find(cell);               //@ read
    return found == cells.end() ? -1 : found->second;   //@ read
  }

  bool undo() {
    if (done.empty()) return false;              //@ no-undo
    Change change = done.back();                 //@ undo
    done.pop_back();                             //@ undo
    // -1 stands for empty here too
    cells[change.cell] = change.before;          //@ undo
    undone.push_back(change);                    //@ undo
    return true;
  }

  bool redo() {
    if (undone.empty()) return false;            //@ no-redo
    Change change = undone.back();               //@ redo
    undone.pop_back();                           //@ redo
    cells[change.cell] = change.after;           //@ redo
    done.push_back(change);                      //@ redo
    return true;
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Can still repeat after a new write',
      js: `
class Sheet {
  constructor() { this.cells = new Map(); this.done = []; this.undone = []; }
  write(cell, value) { this.done.push([cell, this.read(cell), value]); this.cells.set(cell, value); }
  read(cell) { return this.cells.get(cell) ?? -1; }
  undo() {
    const x = this.done.pop();
    if (!x) return false;
    this.cells.set(x[0], x[1]);
    this.undone.push(x);
    return true;
  }
  redo() {
    const x = this.undone.pop();
    if (!x) return false;
    this.cells.set(x[0], x[2]);
    this.done.push(x);
    return true;
  }
}
`,
    },
    {
      name: 'Empties the cell instead of bringing back the old value',
      js: `
class Sheet {
  constructor() { this.cells = new Map(); this.done = []; this.undone = []; }
  write(cell, value) { this.done.push([cell, value]); this.cells.set(cell, value); this.undone = []; }
  read(cell) { return this.cells.get(cell) ?? -1; }
  undo() {
    const x = this.done.pop();
    if (!x) return false;
    this.cells.delete(x[0]);
    this.undone.push(x);
    return true;
  }
  redo() {
    const x = this.undone.pop();
    if (!x) return false;
    this.cells.set(x[0], x[1]);
    this.done.push(x);
    return true;
  }
}
`,
    },
    {
      name: 'Leaves a 0 in a cell that was empty before',
      js: `
class Sheet {
  constructor() { this.cells = new Map(); this.done = []; this.undone = []; }
  write(cell, value) { this.done.push([cell, this.cells.get(cell) ?? 0, value]); this.cells.set(cell, value); this.undone = []; }
  read(cell) { return this.cells.get(cell) ?? -1; }
  undo() {
    const x = this.done.pop();
    if (!x) return false;
    this.cells.set(x[0], x[1]);
    this.undone.push(x);
    return true;
  }
  redo() {
    const x = this.undone.pop();
    if (!x) return false;
    this.cells.set(x[0], x[2]);
    this.done.push(x);
    return true;
  }
}
`,
    },
    {
      name: 'Cannot take back a repeated write',
      js: `
class Sheet {
  constructor() { this.cells = new Map(); this.done = []; this.undone = []; }
  write(cell, value) { this.done.push([cell, this.read(cell), value]); this.cells.set(cell, value); this.undone = []; }
  read(cell) { return this.cells.get(cell) ?? -1; }
  undo() {
    const x = this.done.pop();
    if (!x) return false;
    this.cells.set(x[0], x[1]);
    this.undone.push(x);
    return true;
  }
  redo() {
    const x = this.undone.pop();
    if (!x) return false;
    this.cells.set(x[0], x[2]);
    return true;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the redo stack after a new write', text: 'The notes on it say what followed after a state that no longer exists. A redo would then write an old value over the new one, and nobody would understand why.', wrong: 'Can still repeat after a new write', shows: { calls: [['write', 1, 5], ['undo'], ['write', 1, 8], ['redo'], ['read', 1]] } },
    { title: 'Noting only the new value', text: 'To take back a write you need what stood there before. Read the cell before you write into it. One line later the old value is lost.', wrong: 'Empties the cell instead of bringing back the old value', shows: { calls: [['write', 1, 5], ['write', 1, 8], ['undo'], ['read', 1]] } },
    { title: 'Mixing up empty and 0', text: 'A cell without a value is not a cell with a 0 in it. The note has to remember that nothing was there, here with a -1, in other programs with a null.', wrong: 'Leaves a 0 in a cell that was empty before', shows: { calls: [['write', 1, 5], ['undo'], ['read', 1]] } },
    { title: 'Letting the note disappear after a redo', text: 'A repeated change is an ordinary change again and can be taken back once more. So the note always moves from one stack to the other and is never thrown away on the way.', wrong: 'Cannot take back a repeated write', shows: { calls: [['write', 1, 5], ['undo'], ['redo'], ['undo'], ['read', 1]] } },
  ],
  questions: [
    { q: 'Why not store a copy of the whole table after each change?', a: 'It is easy to get right, and undo is only a change of copy. But a table with 5,000 cells and 5,000 changes needs 25 million entries. Copies pay off when the state is tiny, or when unchanged parts are shared between them.' },
    { q: 'How can one undo take back several changes at once?', a: 'Let a note hold a list of changes. Undo goes through it from back to front, redo from front to back. So “replace all” becomes a single step, and so do letters typed quickly one after the other.' },
    { q: 'What is the command pattern?', a: 'A name for this way of building programs: every action is an object that can do itself and take itself back. The two stacks then need not know what a change is about, whether it moves a picture or deletes a line.' },
    { q: 'How can the history be limited?', a: 'Allow only the last 100 notes and throw away the oldest when a new one comes. The oldest lies at the bottom, where a plain stack cannot reach, so use a queue with two open ends or a ring of 100 places.' },
    { q: 'What if two people work on the same table?', a: 'Then it gets hard. If you take back your write, the other person may have written over it already. Programs for groups usually undo only your own changes and check whether the cell still holds what you wrote.' },
  ],
  related: ['pages-back-and-forward', 'stack-that-knows-its-minimum'],
}
