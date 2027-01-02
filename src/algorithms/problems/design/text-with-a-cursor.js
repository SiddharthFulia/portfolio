const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const SHOWN = 5
const letters = (n) => (n === 1 ? 'one letter' : `${n} letters`)
const quoted = (t) => (t ? `“${t}”` : 'nothing')
const inside = (x, a, b) => Math.max(a, Math.min(b, x))
// The longest that the text gets, so that the drawing can keep its width.
function longest(calls) {
  let length = 0, cursor = 0, most = 0
  for (const [verb, x] of calls) {
    if (verb === 'write') { length += x.length; cursor += x.length } else if (verb === 'erase') { const gone = Math.min(x, cursor); length -= gone; cursor -= gone } else if (verb === 'move') cursor = inside(cursor + x, 0, length)
    most = Math.max(most, length)
  }
  return most
}

export default {
  rank: 640,
  title: 'Text with a cursor',
  known: ['gap buffer', 'two stacks'],
  also: ['design a text editor', 'simple text editor', 'insert and delete at the cursor'],
  level: 'medium',
  tags: ['design', 'stack', 'simulation'],
  topics: ['stacks'],
  about: 'Type, erase and move the cursor in a long text, without shifting everything that stands behind the cursor.',

  task: [
    'Build a class `CursorText`, a text with a cursor that stands between two letters or at one of the ends. It is empty at first. `write(word)` types a word at the cursor, which stands behind the word afterwards. `erase(count)` takes away up to `count` letters just before the cursor and returns how many that were.',
    '`move(steps)` moves the cursor over so many letters, to the right, or to the left for a negative number. At an end of the text it stops. `show()` returns the five letters just before the cursor, or fewer if there are not so many.',
  ],
  call: {
    kind: 'class',
    name: 'CursorText',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: -10, max: 10, least: 1, upTo: 50000, most: 12 } },
    does: { write: { takes: { word: 'string' } }, erase: { takes: { count: 'int' }, gives: 'int' }, move: { takes: { steps: 'int' } }, show: { gives: 'string' } },
    valid({ calls }) {
      for (const [verb, x] of calls) {
        if (verb === 'write' && !/^[a-z]{1,10}$/.test(x)) return 'A word has 1 to 10 small letters from a to z.'
        if (verb === 'erase' && x < 1) return 'erase takes a number from 1 to 10.'
      }
    },
  },
  examples: [
    { in: { calls: [['write', 'hose'], ['move', -2], ['write', 'r'], ['show'], ['move', -10], ['write', 'sea'], ['show'], ['move', 10], ['show'], ['erase', 2], ['show']] }, out: [null, null, null, 'hor', null, null, 'sea', null, 'horse', 2, 'eahor'], why: 'The r goes between o and s. Then the cursor stops at the front, and sea is typed there: seahorse. The last two letters are erased at the end.' },
    { in: { calls: [['write', 'on'], ['move', -1], ['erase', 5], ['show'], ['move', 3], ['show']] }, out: [null, null, 1, '', null, 'n'], why: 'Only the o stands before the cursor, so one letter is erased and nothing is left to show. The n stays.' },
    { in: { calls: [['write', 'abc'], ['move', -3], ['move', 2], ['show'], ['write', 'x'], ['move', 9], ['show']] }, out: [null, null, null, 'ab', null, null, 'abxc'], why: 'Moving to and fro does not change the order of the letters.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'The text can grow to 500,000 letters. Copying all of them for each word comes to billions of letters.' },
    { is: 'Words have 1 to 10 letters', so: 'One call types only a few letters. The work should depend on them and not on the length of the text.', met: ({ calls }) => calls.some(([verb, x]) => verb === 'write' && x.length === 10) },
    { is: '`move` goes over -10 to 10 letters, `erase` takes up to 10' },
  ],
  hints: [
    'Type a word at the very end of a long text, then one at its very front. Which letters have to change their place in the memory each time?',
    'Cut the text into two parts, before and behind the cursor. At which end of each part does something happen when you type, erase or move?',
    'Both parts change only at the end that touches the cursor. Which structure gives and takes only at one end? And in which direction does the part behind the cursor have to lie in it?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the text, | is the cursor', index: false } },
    *steps() {
      const draw = (say, before, behind, tone = {}, vars = {}) => ({ say, vars, text: { cells: [...before, '|', ...behind], tone: { now: [before.length], ...tone } } })
      yield draw('hose is typed. The cursor stands behind the last letter.', 'hose', '')
      yield draw('move -2 takes it two letters to the left, between o and s.', 'ho', 'se')
      yield draw('write r puts the r in where the cursor is: horse. The cursor stands behind the r then.', 'hor', 'se', { good: [2] })
      yield draw('show returns up to five letters before the cursor, here “hor”. What stands behind the cursor does not count.', 'hor', 'se', { good: [0, 1, 2], bad: [4, 5] }, { answer: 'hor' })
      yield draw('move -10 stops at the front, because only three letters are there. Then sea is typed: seahorse.', 'sea', 'horse', { good: [0, 1, 2] })
      yield draw('After move 10 the cursor is at the end. show returns “horse”, never more than five letters.', 'seahorse', '', { good: [3, 4, 5, 6, 7] }, { answer: 'horse' })
      yield draw('erase 2 takes the two letters before the cursor away and returns 2. The text can be long, and each call should still be quick.', 'seahor', '', {}, { answer: 2 })
    },
  },
  hidden: [
    { name: 'Nothing typed yet', in: { calls: [['show'], ['erase', 3], ['move', -1], ['move', 1], ['show']] }, breaks: 'Code that only knows a text after the first word was typed.' },
    { name: 'Exactly five letters', in: { calls: [['write', 'stone'], ['show'], ['write', 's'], ['show']] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'All erased and typed again', in: { calls: [['write', 'abc'], ['erase', 3], ['show'], ['write', 'de'], ['show']] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Always at the front', in: { calls: [['write', 'c'], ['move', -1], ['write', 'b'], ['move', -1], ['write', 'a'], ['show'], ['move', 2], ['show']] }, breaks: 'Code that moves several letters to the other stack as one piece.', catches: ['Shows the end of the text, not what stands before the cursor', 'Leaves the cursor in front of what was typed', 'Moves several letters to the other stack as one piece'] },
    { name: 'Erase in the middle', in: { calls: [['write', 'abcdefgh'], ['move', -3], ['erase', 2], ['show'], ['move', 3], ['show'], ['erase', 4], ['show']] }, breaks: 'Code that shows the end of the text, not what stands before the cursor.', catches: ['Shows the end of the text, not what stands before the cursor'] },
    { name: 'To and fro over many letters', in: { calls: [['write', 'abcdefghij'], ['move', -10], ['move', 4], ['show'], ['move', -2], ['show'], ['move', 7], ['show'], ['move', 10], ['show']] }, breaks: 'Code that lets the cursor run out of the text.', catches: ['Shows the end of the text, not what stands before the cursor', 'Moves several letters to the other stack as one piece', 'Lets the cursor run out of the text'] },
    { name: 'Not a single step', in: { calls: [['write', 'ab'], ['move', 0], ['show'], ['move', -1], ['move', 0], ['show']] }, breaks: 'Code that shows the end of the text, not what stands before the cursor.', catches: ['Shows the end of the text, not what stands before the cursor'] },
    { name: 'Letters behind the cursor stay', in: { calls: [['write', 'xyz'], ['move', -2], ['erase', 10], ['write', 'ab'], ['show'], ['move', 10], ['show']] }, breaks: 'Code that leaves the cursor in front of what was typed.', catches: ['Shows the end of the text, not what stands before the cursor', 'Leaves the cursor in front of what was typed', 'Lets the cursor run out of the text'] },
    { name: 'One look at an empty text', in: { calls: [['show']] }, breaks: 'Code that only knows a text after the first word was typed.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that moves several letters to the other stack as one piece, or that lets the cursor run out of the text.', catches: ['Shows the end of the text, not what stands before the cursor', 'Leaves the cursor in front of what was typed', 'Moves several letters to the other stack as one piece', 'Lets the cursor run out of the text'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Code that leaves the cursor in front of what was typed.', catches: ['Shows the end of the text, not what stands before the cursor', 'Leaves the cursor in front of what was typed'], near: ['one-long-text: js'] },
  ],
  random(r, n = r.int(5, 12)) {
    let room = n > 12 ? Infinity : 11
    return { calls: r.list(n, (i) => {
      const verb = i ? r.pick(n > 12 ? ['write', 'write', 'erase', 'move', 'move', 'show'] : ['write', 'erase', 'move', 'move', 'show', 'show']) : 'write', long = Math.min(room, r.int(1, i ? 3 : 5))
      if (verb === 'write' && long) { room -= long; return [verb, r.word(n > 12 ? r.int(1, 10) : long, 'abcdefghijklmnopqrstuvwxyz')] }
      return verb === 'erase' ? [verb, r.int(1, n > 12 ? 10 : 3)] : verb === 'move' ? [verb, r.int(-4, 4)] : ['show']
    }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['write', 'abcdefghij'] : [['move', -10], ['write', 'xy'], ['erase', 1], ['show']][i % 4])) }),

  approaches: [
    {
      id: 'one-long-text',
      name: 'One text and the place of the cursor',
      time: 'O(n² · k)', space: 'O(n · k)', growth: false,
      cost: 'For n calls that type up to k letters each. The slow calls are `write` and `erase`: every letter behind the cursor gets a new place, and that can be the whole text. `move` and `show` are quick.',
      idea: 'Keep the text as it is and beside it a number: how many letters stand before the cursor. To type, cut the text there, and join the front part, the word and the rest again. To erase, leave out the last letters of the front part. To move, change the number, but not below 0 and not above the length.',
      right: 'After every call the text is exactly what a reader would see, and the number says how much of it stands before the cursor. All answers are read directly from these two.',
      use: 'For short texts such as a search field. There the copying is not noticed, and nothing is shorter to write.',
      views: { text: { type: 'row', label: 'the text, letter by letter' } },
      *steps({ calls }) {
        let text = '', cursor = 0
        const out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { cursor, ...vars }, text: { cells: text, at: { cursor }, tone } })
        yield draw('begin', 'The text is empty. The number `cursor` says how many letters stand before the cursor.'.replaceAll('`', ''))
        for (const [verb, x] of calls) {
          if (verb === 'write') {
            const behind = text.length - cursor
            text = text.slice(0, cursor) + x + text.slice(cursor)
            cursor += x.length
            out.push(null)
            yield draw('write', `write ${x}: ${behind ? `${behind === 1 ? 'the letter' : `the ${behind} letters`} behind the cursor had to move ${letters(x.length).replace(/ letters?$/, '')} to the right to make room.` : 'nothing stands behind the cursor, so nothing has to move.'}`, { good: range(cursor - x.length, cursor), now: range(cursor, text.length) }, { moved: behind })
          } else if (verb === 'erase') {
            const gone = Math.min(x, cursor), behind = text.length - cursor
            if (gone) yield draw('erase', `erase ${x}: ${gone < x ? `only ${letters(gone)} before the cursor, so ${gone === 1 ? 'it goes' : 'these go'}.` : `${gone === 1 ? 'the letter' : `the ${gone} letters`} before the cursor ${gone === 1 ? 'goes' : 'go'}.`}`, { bad: range(cursor - gone, cursor) })
            text = text.slice(0, cursor - gone) + text.slice(cursor)
            cursor -= gone
            out.push(gone)
            yield draw('erase', gone ? `${behind ? `${behind === 1 ? 'The letter' : `The ${behind} letters`} behind the cursor had to close the gap. ` : 'Nothing stood behind them, so nothing has to move. '}The answer is ${gone}.` : `erase ${x}: no letter stands before the cursor. The answer is 0.`, { now: gone ? range(cursor, text.length) : [] }, { moved: gone ? behind : 0, answer: gone })
          } else if (verb === 'move') {
            const old = cursor
            cursor = inside(cursor + x, 0, text.length)
            out.push(null)
            yield draw('move', `move ${x}: only the number changes, from ${old} to ${cursor}.${cursor !== old + x ? ` The text ${x < 0 ? 'begins' : 'ends'} there.` : ''}`)
          } else {
            const answer = text.slice(Math.max(0, cursor - SHOWN), cursor)
            out.push(answer)
            yield draw('show', `show: ${answer ? `the ${answer.length === 1 ? 'letter' : `${answer.length} letters`} before place ${cursor}. The answer is ${quoted(answer)}` : 'nothing stands before the cursor. The answer is an empty text'}.`, { good: range(cursor - answer.length, cursor) }, { answer })
          }
        }
        return out
      },
      code: {
        python: `
class CursorText:
    def __init__(self):
        self.text = ""                              #@ begin
        self.cursor = 0                             #@ begin

    def write(self, word):
        c = self.cursor
        self.text = self.text[:c] + word + self.text[c:]   #@ write
        self.cursor += len(word)                    #@ write

    def erase(self, count):
        c = self.cursor
        gone = min(count, c)                        #@ erase
        self.text = self.text[:c - gone] + self.text[c:]   #@ erase
        self.cursor -= gone                         #@ erase
        return gone

    def move(self, steps):
        self.cursor = max(0, min(len(self.text), self.cursor + steps))   #@ move

    def show(self):
        return self.text[max(0, self.cursor - 5):self.cursor]   #@ show
`,
        js: `
class CursorText {
  constructor() {
    this.text = '';                                 //@ begin
    this.cursor = 0;                                //@ begin
  }
  write(word) {
    const { text, cursor } = this;
    this.text = text.slice(0, cursor) + word + text.slice(cursor);   //@ write
    this.cursor += word.length;                     //@ write
  }
  erase(count) {
    const { text, cursor } = this;
    const gone = Math.min(count, cursor);           //@ erase
    this.text = text.slice(0, cursor - gone) + text.slice(cursor);   //@ erase
    this.cursor -= gone;                            //@ erase
    return gone;
  }
  move(steps) {
    this.cursor = Math.max(0, Math.min(this.text.length, this.cursor + steps));   //@ move
  }
  show() {
    return this.text.slice(Math.max(0, this.cursor - 5), this.cursor);   //@ show
  }
}
`,
        java: `
class CursorText {
  private final StringBuilder text = new StringBuilder();   //@ begin
  private int cursor = 0;                           //@ begin

  void write(String word) {
    text.insert(cursor, word);                      //@ write
    cursor += word.length();                        //@ write
  }

  int erase(int count) {
    int gone = Math.min(count, cursor);             //@ erase
    text.delete(cursor - gone, cursor);             //@ erase
    cursor -= gone;                                 //@ erase
    return gone;
  }

  void move(int steps) {
    cursor = Math.max(0, Math.min(text.length(), cursor + steps));   //@ move
  }

  String show() {
    return text.substring(Math.max(0, cursor - 5), cursor);   //@ show
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

class CursorText {
  string text;                                      //@ begin
  int cursor = 0;                                   //@ begin

 public:
  void write(const string& word) {
    text.insert(cursor, word);                      //@ write
    cursor += word.size();                          //@ write
  }

  int erase(int count) {
    int gone = min(count, cursor);                  //@ erase
    text.erase(cursor - gone, gone);                //@ erase
    cursor -= gone;                                 //@ erase
    return gone;
  }

  void move(int steps) {
    cursor = max(0, min((int)text.size(), cursor + steps));   //@ move
  }

  string show() {
    int first = max(0, cursor - 5);                 //@ show
    return text.substr(first, cursor - first);      //@ show
  }
};
`,
      },
    },
    {
      id: 'two-stacks-at-the-cursor',
      name: 'Two stacks that meet at the cursor',
      time: 'O(n · k)', space: 'O(n · k)',
      cost: 'For n calls that type, erase or pass up to k letters each. Every one of these letters is put on a stack or taken off once in that call. How long the text is plays no part.',
      idea: [
        'Whatever you do, it happens at the cursor. So cut the text there into two stacks. The left one holds the letters before the cursor, the last one on top. The right one holds those behind it, and here the nearest one lies on top too. The two tops face each other, and the cursor is the gap between them.',
        'Typing puts letters on the left stack and erasing takes them off. The right stack is not touched, no matter how high it is.',
        'Moving by one letter means: take the top of one stack and put it on the other. The answer to `show` lies ready, it is the top of the left stack, five letters deep.',
      ],
      right: 'Read the left stack from the bottom up and then the right one from the top down, and you have the text. Typing and erasing change it only at the cursor. A letter that changes from one top to the other keeps its neighbours, so reading gives the same text as before, and only the gap has moved.',
      use: 'For every text field with a cursor, and wherever changes keep happening close to each other. If somebody jumps to and fro over the whole text, a jump costs as much as the letters it passes.',
      views: { both: { type: 'row', label: 'left stack, gap, right stack', index: false } },
      *steps({ calls }) {
        const left = [], right = [], out = [], slots = Math.max(6, longest(calls) + 1)
        const draw = (at, say, tone = {}, vars = {}) => {
          const cells = [...left, ...Array(slots - left.length - right.length).fill(''), ...[...right].reverse()]
          return { at, say, vars, both: { cells, at: { cursor: left.length }, tone, span: { left: [0, left.length - 1], right: [slots - right.length, slots - 1] } } }
        }
        const top = () => left.length - 1, other = () => slots - right.length
        yield draw('begin', 'Two empty stacks. The left one grows from the left edge, the right one from the right edge, and the cursor is the gap between them.')
        for (const [verb, x] of calls) {
          if (verb === 'write') {
            left.push(...x)
            out.push(null)
            yield draw('write', `write ${x}: put ${x.length === 1 ? 'it' : 'the letters one by one'} on the left stack. ${right.length ? `The ${letters(right.length)} on the right stay${right.length === 1 ? 's' : ''} where they are.`.replace('one letter on the right stays where they are', 'letter on the right stays where it is') : 'The right stack stays empty.'}`, { good: range(left.length - x.length, left.length) })
          } else if (verb === 'erase') {
            const gone = Math.min(x, left.length)
            if (gone) yield draw(['erase', 'off'], `erase ${x}: take ${gone === 1 ? 'the top letter' : `${gone} letters`} off the left stack${gone < x ? ', there are no more' : ''}.`, { bad: range(left.length - gone, left.length) })
            left.length -= gone
            out.push(gone)
            yield draw(gone ? 'gone' : ['erase', 'gone'], gone ? `No other letter was touched. The answer is ${gone}.` : `erase ${x}: the left stack is empty. The answer is 0.`, {}, { answer: gone })
          } else if (verb === 'move') {
            out.push(null)
            const some = Math.min(Math.abs(x), x < 0 ? left.length : right.length), at = x < 0 ? 'left' : 'right', edge = some < Math.abs(x) ? ` Then the ${at} stack is empty, and the cursor stops.` : ''
            if (!some) { yield draw(at, x ? `move ${x}: the ${at} stack is empty, so the cursor cannot go on.` : 'move 0: no letter is passed.'); continue }
            for (let n = 1; n <= some; n++) {
              const c = x < 0 ? left.pop() : right.pop()
              ;(x < 0 ? right : left).push(c)
              const mark = { now: [x < 0 ? other() : top()] }
              if (some <= 2) yield draw(at, `move ${x}: the ${c} goes from the top of the ${at} stack to the top of the ${x < 0 ? 'right' : 'left'} one.${n === some ? edge || ' The text reads the same, only the gap has moved.' : ''}`, mark)
            }
            if (some > 2) yield draw(at, `move ${x}: one after the other, ${some} letters go from the top of the ${at} stack to the top of the ${x < 0 ? 'right' : 'left'} one.${edge}`, { now: x < 0 ? range(other(), other() + some) : range(left.length - some, left.length) })
          } else {
            const answer = left.slice(-SHOWN).join('')
            out.push(answer)
            yield draw('show', answer ? `show: read ${answer.length === 1 ? 'the top letter' : `the upper ${answer.length} letters`} of the left stack. The answer is ${quoted(answer)}.` : 'show: the left stack is empty. The answer is an empty text.', { good: range(left.length - answer.length, left.length) }, { answer })
          }
        }
        return out
      },
      code: {
        python: `
class CursorText:
    def __init__(self):
        self.left = []                              #@ begin
        self.right = []                             #@ begin

    def write(self, word):
        self.left.extend(word)                      #@ write

    def erase(self, count):
        gone = min(count, len(self.left))           #@ erase
        for _ in range(gone):                       #@ erase
            self.left.pop()                         #@ off
        return gone                                 #@ gone

    def move(self, steps):
        while steps < 0 and self.left:              #@ left
            self.right.append(self.left.pop())      #@ left
            steps += 1
        while steps > 0 and self.right:             #@ right
            self.left.append(self.right.pop())      #@ right
            steps -= 1

    def show(self):
        return "".join(self.left[-5:])              #@ show
`,
        js: `
class CursorText {
  constructor() {
    this.left = [];                                 //@ begin
    this.right = [];                                //@ begin
  }
  write(word) {
    for (const letter of word) this.left.push(letter);   //@ write
  }
  erase(count) {
    const gone = Math.min(count, this.left.length);   //@ erase
    for (let i = 0; i < gone; i++) this.left.pop();     //@ erase off
    return gone;                                        //@ gone
  }
  move(steps) {
    for (; steps < 0 && this.left.length; steps++) {    //@ left
      this.right.push(this.left.pop());                 //@ left
    }
    for (; steps > 0 && this.right.length; steps--) {   //@ right
      this.left.push(this.right.pop());                 //@ right
    }
  }
  show() {
    return this.left.slice(-5).join('');            //@ show
  }
}
`,
        java: `
class CursorText {
  private final StringBuilder left = new StringBuilder();    //@ begin
  private final StringBuilder right = new StringBuilder();   //@ begin

  void write(String word) {
    left.append(word);                              //@ write
  }

  int erase(int count) {
    int gone = Math.min(count, left.length());      //@ erase
    left.setLength(left.length() - gone);                    //@ erase off
    return gone;                                             //@ gone
  }

  void move(int steps) {
    for (; steps < 0 && left.length() > 0; steps++) pass(left, right);    //@ left
    for (; steps > 0 && right.length() > 0; steps--) pass(right, left);   //@ right
  }

  private void pass(StringBuilder from, StringBuilder to) {
    int top = from.length() - 1;
    to.append(from.charAt(top));
    from.setLength(top);
  }

  String show() {
    return left.substring(Math.max(0, left.length() - 5));   //@ show
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

class CursorText {
  string left, right;                               //@ begin

  static void pass(string& from, string& to) {
    to.push_back(from.back());
    from.pop_back();
  }

 public:
  void write(const string& word) {
    left += word;                                   //@ write
  }

  int erase(int count) {
    int gone = min(count, (int)left.size());        //@ erase
    left.resize(left.size() - gone);                //@ erase off
    return gone;                                    //@ gone
  }

  void move(int steps) {
    for (; steps < 0 && !left.empty(); steps++) pass(left, right);    //@ left
    for (; steps > 0 && !right.empty(); steps--) pass(right, left);   //@ right
  }

  string show() {
    return left.substr(max(0, (int)left.size() - 5));   //@ show
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Shows the end of the text, not what stands before the cursor',
      js: `
class CursorText {
  constructor() { this.text = ''; this.cursor = 0; }
  write(word) {
    this.text = this.text.slice(0, this.cursor) + word + this.text.slice(this.cursor);
    this.cursor += word.length;
  }
  erase(count) {
    const gone = Math.min(count, this.cursor);
    this.text = this.text.slice(0, this.cursor - gone) + this.text.slice(this.cursor);
    this.cursor -= gone;
    return gone;
  }
  move(steps) { this.cursor = Math.max(0, Math.min(this.text.length, this.cursor + steps)); }
  show() { return this.text.slice(-5); }
}
`,
    },
    {
      name: 'Leaves the cursor in front of what was typed',
      js: `
class CursorText {
  constructor() { this.text = ''; this.cursor = 0; }
  write(word) {
    if (this.cursor === this.text.length) { this.cursor += word.length; this.text += word; }
    else this.text = this.text.slice(0, this.cursor) + word + this.text.slice(this.cursor);
  }
  erase(count) {
    const gone = Math.min(count, this.cursor);
    this.text = this.text.slice(0, this.cursor - gone) + this.text.slice(this.cursor);
    this.cursor -= gone;
    return gone;
  }
  move(steps) { this.cursor = Math.max(0, Math.min(this.text.length, this.cursor + steps)); }
  show() { return this.text.slice(Math.max(0, this.cursor - 5), this.cursor); }
}
`,
    },
    {
      name: 'Moves several letters to the other stack as one piece',
      js: `
class CursorText {
  constructor() { this.left = []; this.right = []; }
  write(word) { this.left.push(...word); }
  erase(count) {
    const gone = Math.min(count, this.left.length);
    this.left.length -= gone;
    return gone;
  }
  move(steps) {
    const [a, b] = steps < 0 ? [this.left, this.right] : [this.right, this.left];
    const some = Math.min(Math.abs(steps), a.length);
    b.push(...a.splice(a.length - some));
  }
  show() { return this.left.slice(-5).join(''); }
}
`,
    },
    {
      name: 'Lets the cursor run out of the text',
      js: `
class CursorText {
  constructor() { this.text = ''; this.cursor = 0; }
  write(word) {
    this.text = this.text.slice(0, Math.max(0, this.cursor)) + word + this.text.slice(Math.max(0, this.cursor));
    this.cursor += word.length;
  }
  erase(count) {
    const gone = Math.max(0, Math.min(count, this.cursor));
    this.text = this.text.slice(0, this.cursor - gone) + this.text.slice(this.cursor);
    this.cursor -= gone;
    return gone;
  }
  move(steps) { this.cursor += steps; }
  show() { return this.text.slice(Math.max(0, this.cursor - 5), Math.max(0, this.cursor)); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Showing the end of the text', text: '`show` asks for the letters before the cursor. They are the last ones of the text only as long as nobody has moved to the left.', wrong: 'Shows the end of the text, not what stands before the cursor', shows: { calls: [['write', 'abc'], ['move', -1], ['show']] } },
    { title: 'Forgetting that typing moves the cursor', text: 'After `write` the cursor stands behind the new word, also in the middle of the text. Otherwise the next word lands in front of the last one.', wrong: 'Leaves the cursor in front of what was typed', shows: { calls: [['write', 'd'], ['move', -1], ['write', 'ab'], ['show']] } },
    { title: 'Moving a whole piece at once', text: 'On the other stack the letters have to lie the other way round, because the nearest one belongs on top. One after the other that happens by itself. If you copy three letters as one piece, their order is wrong.', wrong: 'Moves several letters to the other stack as one piece', shows: { calls: [['write', 'abc'], ['move', -2], ['move', 1], ['show']] } },
    { title: 'Leaving the text', text: 'Ten steps to the left from the third letter end at the front, not seven places before it. With two stacks this is the question whether the stack is empty.', wrong: 'Lets the cursor run out of the text', shows: { calls: [['write', 'ab'], ['move', 5], ['show']] } },
  ],
  questions: [
    { q: 'Why does the right stack lie the other way round?', a: 'Because the letter that is needed next is the one just behind the cursor, and a stack gives away only its top. The last letter of the text lies at the very bottom, it is needed last.' },
    { q: 'How do real editors do it?', a: 'Some keep both stacks in one long list, the left one from the front and the right one from the back, with a gap between them. That is called a gap buffer, and it looks just like the drawing here. Others cut the text into pieces and hang them into a tree, so that even far jumps are quick.' },
    { q: 'What happens when the gap is full?', a: 'With two lists that grow by themselves nothing happens. In a single list of fixed length a longer list is made, usually twice as long, and both parts are copied to its two ends. That is rare enough to cost nothing on average.' },
    { q: 'Would a linked list of letters be just as good?', a: 'It can also put in and take out at the cursor without moving anything, and each step goes to a neighbour. But each letter then needs two arrows as well, which takes many times the memory and is slower to walk through.' },
    { q: 'How do I get the whole text?', a: 'Join the left stack from the bottom up with the right stack from the top down. That takes one step for each letter, so do it when the text is saved and not after each key.' },
  ],
  related: ['undo-and-redo', 'pages-back-and-forward', 'stack-that-knows-its-minimum', 'queue-in-a-ring'],
}
