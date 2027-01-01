const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

// A valid row of n brackets, n even. `up` is the chance that the next one opens, where both are possible.
function build(r, n, up) {
  let row = '', open = 0
  for (let left = n; left > 0; left--) if (!open || (left > open && r.chance(up))) { row += '('; open++ } else { row += ')'; open-- }
  return row
}

export default {
  rank: 10002,
  title: 'Remove the outer brackets',
  also: ['remove outermost parentheses', 'primitive decomposition of brackets', 'strip the outer parentheses'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'stacks-and-queues': 'brackets-and-expressions' },
  tags: ['stack', 'counting'],
  topics: ['stacks'],
  about: 'Boxes with boxes in them stand in a line. Throw away those that stand on the floor and keep what was inside.',

  task: [
    'Boxes stand side by side on the floor, and each one may hold more boxes, which may hold boxes again. The line is written down with brackets: `(` is the left wall of a box and `)` its right wall. So `(())` is a box with an empty box in it.',
    'Now you unpack every box that stands on the floor, once. It is thrown away, and whatever it held stands in its place, still closed. You get the `line` before that. Return the line afterwards. It is an empty text if all boxes were empty.',
  ],
  call: {
    name: 'unpackOnce',
    takes: { line: { type: 'string', label: 'Line of boxes', letters: '()', lettersSay: 'only round brackets', least: 2, upTo: 200000, most: 12 } },
    gives: 'string',
    valid: ({ line }) => {
      let open = 0
      for (const c of line) { open += c === '(' ? 1 : -1; if (open < 0) return 'There is a right wall without a left one before it.' }
      return open ? 'A box has no right wall.' : undefined
    },
  },
  examples: [
    { in: { line: '((()))()()' }, out: '(())', why: 'Three boxes stand on the floor. Only the first one held something, a box with another box in it. This box stays as it is.' },
    { in: { line: '(()()(()))' }, out: '()()(())', why: 'A single box stands on the floor, with three boxes in it. Only the outer one goes. The last of the three still holds its own.' },
    { in: { line: '()()()()' }, out: '', why: 'All four boxes are empty. They are thrown away and nothing is left.' },
  ],
  limits: [
    { is: '2 to 200,000 brackets', so: 'Cutting single brackets out of a text moves everything behind them, up to 200,000 letters for each cut.', met: ({ line }) => line.length === 2 || line.length === 200000 },
  ],
  hints: [
    'How can you tell where the first box on the floor ends? Its right wall is not always the first `)`.',
    'While you read from left to right, count how many boxes are open. What is this number when you come to the left wall of a box on the floor?',
    'A wall belongs to a box on the floor when no other box is open around it. Think about whether you have to look at the count before or after you change it, and why this differs for the two kinds of wall.',
  ],
  asks: {
    views: { line: { type: 'row', label: 'line' }, rest: { type: 'row', label: 'what stays', index: false } },
    *steps({ line }) {
      const draw = (say, tone, upTo = 0) => ({ say, line: { cells: line, tone }, rest: { cells: [...line].map((c, i) => (i < upTo && ![0, 5, 6, 7, 8, 9].includes(i) ? c : null)) } })
      yield draw('Ten brackets are five boxes. Each box has a left wall and a right wall.', {})
      yield draw('The first box on the floor ends at the third right wall. Its own two walls are taken away.', { bad: [0, 5] }, 0)
      yield draw('What was in it stays as it is: a box that holds an empty one.', { bad: [0, 5], good: [1, 2, 3, 4] }, 6)
      yield draw('The other two boxes on the floor are empty. They are thrown away, and nothing takes their place.', { gone: [0, 5], bad: [6, 7, 8, 9] }, 10)
      yield draw('What is left is (()). The outer one of these was inside before, so nobody unpacks it.', { gone: [0, 5, 6, 7, 8, 9], good: [1, 2, 3, 4] }, 10)
    },
  },
  hidden: [
    { name: 'One empty box', in: { line: '()' }, breaks: 'Unpacking only boxes that hold something. An empty one on the floor is thrown away too.', catches: ['Leaves empty boxes standing'] },
    { name: 'Three empty boxes', in: { line: '()()()' }, breaks: 'Taking away the first and the last bracket of the line. Each of the three boxes stands on the floor.', catches: ['Takes off only the first and the last bracket', 'Leaves empty boxes standing'] },
    { name: 'One box full of boxes', in: { line: '(()()())' }, breaks: 'Ending a box at the first right wall. The outer one ends only at the last bracket.', catches: ['Ends a box at the first right wall'] },
    { name: 'Four boxes inside each other', in: { line: '(((())))' }, breaks: 'Making one bracket out of each double one. Only the outermost of four levels may go, and this way two are gone.', catches: ['Makes one bracket out of two equal neighbours'] },
    { name: 'A full one beside an empty one', in: { line: '((())())' }, breaks: 'The double brackets again. The left walls lose one and the right walls two, so the new line is not even valid.', catches: ['Makes one bracket out of two equal neighbours'] },
    { name: 'An empty box between two full ones', in: { line: '(())()(())' }, breaks: 'Code that leaves an empty box where it is, because there is nothing to unpack.', catches: ['Leaves empty boxes standing', 'Takes off only the first and the last bracket'] },
    { name: 'Deep on the right side', in: { line: '(()((())))' }, breaks: 'Waiting for the first right wall. The outer box holds two boxes, and the first right wall belongs to the smaller one.', catches: ['Ends a box at the first right wall'] },
    { name: 'Largest size, all inside each other', size: 200000, make: (r, n) => ({ line: '('.repeat(n / 2) + ')'.repeat(n / 2) }), want: ({ line }) => line.slice(1, -1), breaks: 'A function that calls itself for each box inside. Here it goes 100,000 calls deep.', catches: ['Ends a box at the first right wall'] },
    { name: 'Largest size, only empty boxes', size: 200000, make: (r, n) => ({ line: '()'.repeat(n / 2) }), want: () => '', breaks: 'Cutting the walls out of the text one by one. All 200,000 of them have to go.', catches: ['Leaves empty boxes standing', 'Takes off only the first and the last bracket'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Every rule that only looks at the neighbours of a bracket and not at all that is open around it.', catches: ['Makes one bracket out of two equal neighbours', 'Ends a box at the first right wall'] },
  ],
  random: (r, n = 2 * r.int(1, 6)) => ({ line: build(r, n - (n % 2), n > 12 ? 0.5 : r.pick([0.35, 0.5, 0.65])) }),
  worst: (n) => ({ line: build({ chance: () => true }, n - (n % 2), 1) }),

  approaches: [
    {
      id: 'find-the-partner',
      name: 'Find the partner of every wall with a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each left wall goes on the stack once and comes off once. Besides the stack there is one mark for each place.',
      idea: [
        'First find out which two walls belong together. Left walls wait on a stack, as places in the line. A right wall always belongs to the left one that came last, so its partner lies on top.',
        'Take the partner off and look at what is left on the stack. If something still waits there, these are boxes around this one, and it stays. If the stack is empty, nothing is around it, so the box stands on the floor and both walls get a mark.',
        'At the end write down everything without a mark.',
      ],
      right: 'After the partner is taken off, the stack holds the left walls of exactly those boxes that are open at this moment. Each of them began before this box and ends behind it, so it is a box around it. An empty stack therefore means that there is no box around, and that is what “stands on the floor” says.',
      use: 'When you need the pairs themselves as well, for example to look up how large each box is.',
      views: { line: { type: 'row', label: 'line' }, waiting: { type: 'stack', label: 'index of each open left wall' }, rest: { type: 'row', label: 'what stays', index: false } },
      *steps({ line }) {
        const n = line.length, waiting = [], floor = []
        const view = (tone = {}, top) => ({ line: { cells: line, tone: { gone: floor, ...tone } }, waiting: { cells: waiting, tone: top ? { [top]: [waiting.length - 1] } : {} } })
        yield { at: 'begin', say: 'Look for the two walls of each box first. No left wall waits yet. The index counts from 0.', vars: {}, ...view(), rest: { cells: Array(n).fill(null) } }
        for (const [i, c] of [...line].entries()) {
          if (c === '(') {
            waiting.push(i)
            yield { at: 'push', say: waiting.length > 1 ? `Index ${i} goes on top: this box stands in the one that began at index ${waiting.at(-2)}.` : `Nothing waits. Index ${i} goes on the stack until its right wall comes.`, vars: { i }, ...view({ now: [i] }, 'now') }
          } else {
            const start = waiting.pop(), outer = !waiting.length
            if (outer) floor.push(start, i)
            yield { at: ['pop', ...(outer ? ['outer'] : [])], say: `The right wall at index ${i} belongs to the top, index ${start}. ${outer ? 'The stack is empty now, so this box stands on the floor and goes.' : `Index ${waiting.at(-1)} still waits below, so there is a box around it.`}`, vars: { i, start }, ...view(outer ? { bad: [start, i] } : { good: [start, i] }) }
          }
        }
        const rest = [...line].map((c, i) => (floor.includes(i) ? null : c))
        yield { at: 'end', say: floor.length < n ? 'Write down all walls that got no mark.' : 'All boxes stood on the floor, so nothing is left.', vars: {}, ...view(), rest: { cells: rest, tone: { good: range(0, n).filter((i) => rest[i]) } } }
        return rest.join('')
      },
      code: {
        python: `
def unpack_once(line):
    waiting, goes = [], [False] * len(line)         #@ begin
    for i, wall in enumerate(line):
        if wall == "(":
            waiting.append(i)                       #@ push
        else:
            start = waiting.pop()                   #@ pop
            if not waiting:                         #@ pop
                goes[start] = goes[i] = True        #@ outer
    return "".join(c for c, g in zip(line, goes) if not g)   #@ end
`,
        js: `
function unpackOnce(line) {
  const waiting = [], goes = new Array(line.length).fill(false);   //@ begin
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "(") {
      waiting.push(i);                              //@ push
    } else {
      const start = waiting.pop();                  //@ pop
      if (!waiting.length) {                        //@ pop
        goes[start] = goes[i] = true;               //@ outer
      }
    }
  }
  return [...line].filter((_, i) => !goes[i]).join("");   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String unpackOnce(String line) {
    Deque<Integer> waiting = new ArrayDeque<>();    //@ begin
    boolean[] goes = new boolean[line.length()];    //@ begin
    for (int i = 0; i < line.length(); i++) {
      if (line.charAt(i) == '(') {
        waiting.push(i);                            //@ push
      } else {
        int start = waiting.pop();                  //@ pop
        if (waiting.isEmpty()) {                    //@ pop
          goes[start] = goes[i] = true;             //@ outer
        }
      }
    }
    StringBuilder rest = new StringBuilder();
    for (int i = 0; i < line.length(); i++) {
      if (!goes[i]) rest.append(line.charAt(i));    //@ end
    }
    return rest.toString();                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string unpackOnce(const string& line) {
  vector<int> waiting;                              //@ begin
  vector<bool> goes(line.size(), false);            //@ begin
  for (int i = 0; i < (int)line.size(); i++) {
    if (line[i] == '(') {
      waiting.push_back(i);                         //@ push
    } else {
      int start = waiting.back();                   //@ pop
      waiting.pop_back();                           //@ pop
      if (waiting.empty()) {                        //@ pop
        goes[start] = goes[i] = true;               //@ outer
      }
    }
  }
  string rest;
  for (int i = 0; i < (int)line.size(); i++) {
    if (!goes[i]) rest += line[i];                  //@ end
  }
  return rest;                                      //@ end
}
`,
      },
    },
    {
      id: 'watch-the-depth',
      name: 'Keep what has an open box around it',
      time: 'O(n)', space: 'O(1)',
      cost: 'One look at each bracket and one number to remember. The new line itself is not counted as space.',
      idea: [
        'You need not know which walls belong together. For each wall it is enough to know whether a box is open around it, and a count of the open boxes tells that.',
        'At a left wall the count before it says how many boxes are around. At a right wall its own box is still counted, so take it off first and look then. In both cases: above 0 the wall stays, at 0 it goes.',
        'So the order is always the same. First let a right wall lower the count, then decide, then let a left wall raise it.',
      ],
      right: 'At the moment of the decision the box of this wall itself is not in the count, neither for a left wall nor for a right one. What is counted are the boxes that began before it and have not ended, and those are the boxes around it. Both walls of a box see the same boxes around them, so they always stay together or go together.',
      use: 'The usual way, also when the line comes in piece by piece and is not kept.',
      views: { line: { type: 'row', label: 'line' }, around: { type: 'row', label: 'open boxes around each wall', index: false }, rest: { type: 'row', label: 'what stays', index: false } },
      *steps({ line }) {
        const n = line.length, around = Array(n).fill(null), rest = Array(n).fill(null)
        const view = (i) => { const all = range(0, n).filter((k) => around[k] !== null), zero = all.filter((k) => !around[k]), more = all.filter((k) => around[k]); return { line: { cells: line, tone: { gone: zero, ...(i === undefined ? {} : { now: [i] }) } }, around: { cells: around, tone: { bad: zero, good: more } }, rest: { cells: rest, tone: i !== undefined && around[i] ? { good: [i] } : {} } } }
        let open = 0
        yield { at: 'begin', say: 'No box is open. For each wall ask how many boxes are around it, its own one not counted.', vars: { open }, ...view() }
        for (const [i, c] of [...line].entries()) {
          if (c === ')') open--
          around[i] = open
          if (open) rest[i] = c
          const boxes = open === 1 ? 'one box' : `${open} boxes`
          yield c === '('
            ? { at: ['look', ...(open ? ['keep'] : []), 'opens'], say: open ? `Index ${i}: ${boxes} ${open === 1 ? 'is' : 'are'} open around this left wall, so it stays. Then the new box counts too.` : `Index ${i}: no box is open, so this one stands on the floor and its left wall goes. Then count it.`, vars: { open: open + 1 }, ...view(i) }
            : { at: ['closes', 'look', ...(open ? ['keep'] : [])], say: open ? `Index ${i}: the box ends and no longer counts. There ${open === 1 ? 'is' : 'are'} still ${boxes} around it, so its right wall stays.` : `Index ${i}: the box ends and the count falls to 0. Nothing is around it, so its right wall goes too.`, vars: { open }, ...view(i) }
          if (c === '(') open++
        }
        yield { at: 'end', say: rest.some(Boolean) ? 'All walls with a 0 are gone. The others are the new line.' : 'Every wall has a 0, so the new line is empty.', vars: { open }, ...view() }
        return rest.join('')
      },
      code: {
        python: `
def unpack_once(line):
    rest, open_boxes = [], 0        #@ begin
    for wall in line:
        if wall == ")":
            open_boxes -= 1         #@ closes
        if open_boxes > 0:          #@ look
            rest.append(wall)       #@ keep
        if wall == "(":
            open_boxes += 1         #@ opens
    return "".join(rest)            #@ end
`,
        js: `
function unpackOnce(line) {
  const rest = [];
  let open = 0;                     //@ begin
  for (const wall of line) {
    if (wall === ")") {
      open--;                       //@ closes
    }
    if (open > 0) {                 //@ look
      rest.push(wall);              //@ keep
    }
    if (wall === "(") {
      open++;                       //@ opens
    }
  }
  return rest.join("");             //@ end
}
`,
        java: `
class Solution {
  static String unpackOnce(String line) {
    StringBuilder rest = new StringBuilder();
    int open = 0;                   //@ begin
    for (char wall : line.toCharArray()) {
      if (wall == ')') {
        open--;                     //@ closes
      }
      if (open > 0) {               //@ look
        rest.append(wall);          //@ keep
      }
      if (wall == '(') {
        open++;                     //@ opens
      }
    }
    return rest.toString();         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string unpackOnce(const string& line) {
  string rest;
  int open = 0;                     //@ begin
  for (char wall : line) {
    if (wall == ')') {
      open--;                       //@ closes
    }
    if (open > 0) {                 //@ look
      rest += wall;                 //@ keep
    }
    if (wall == '(') {
      open++;                       //@ opens
    }
  }
  return rest;                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes off only the first and the last bracket',
      js: `
function unpackOnce(line) {
  return line.slice(1, -1);
}
`,
    },
    {
      name: 'Leaves empty boxes standing',
      js: `
function unpackOnce(line) {
  let rest = "", open = 0, start = 0;
  for (let i = 0; i < line.length; i++) {
    open += line[i] === "(" ? 1 : -1;
    if (open) continue;
    rest += i - start > 1 ? line.slice(start + 1, i) : "()";
    start = i + 1;
  }
  return rest;
}
`,
    },
    {
      name: 'Ends a box at the first right wall',
      js: `
function unpackOnce(line) {
  const rest = [];
  let inside = false;
  for (const wall of line) {
    if (!inside) inside = wall === "(";
    else if (wall === ")") inside = false;
    else rest.push(wall);
  }
  return rest.join("");
}
`,
    },
    {
      name: 'Makes one bracket out of two equal neighbours',
      js: `
function unpackOnce(line) {
  return line.replaceAll("((", "(").replaceAll("))", ")");
}
`,
    },
  ],
  mistakes: [
    { title: 'Seeing the line as one box', text: 'The first and the last bracket are partners only when a single box stands on the floor. With two boxes they belong to different ones, and the walls in the middle have to go too.', wrong: 'Takes off only the first and the last bracket', shows: { line: '(())(())' } },
    { title: 'Stopping at the first right wall', text: 'The first `)` closes the newest box and not the outermost. Without counting you take the wall of a box that should stay.', wrong: 'Ends a box at the first right wall', shows: { line: '(()())' } },
    { title: 'Making an exception for empty boxes', text: 'An empty box on the floor is thrown away like all others. The rule about the count covers it, so it needs no case of its own.', wrong: 'Leaves empty boxes standing', shows: { line: '()(())' } },
    { title: 'Deciding at the wrong moment', text: 'If a left wall is counted before you look, every box seems to have one around it, and no left wall ever goes. Look first, then raise the count. At a right wall it is the other way round.' },
  ],
  questions: [
    { q: 'Why is the order different for the two walls?', a: 'The box itself must not be counted as a box around it. A left wall raises the count, so look before that. A right wall lowers it, so look after that. Then both see the same number.' },
    { q: 'What if the boxes on the next level should be unpacked as well?', a: 'Keep only walls with a count above 1 instead of above 0. In general, to take away k levels at once, compare the count with k − 1.' },
    { q: 'How do I get the boxes on the floor as a list?', a: 'A new one begins whenever the count is 0 before a left wall, and it ends where the count comes back to 0. Cut the line at these places.' },
    { q: 'Is the new line always valid?', a: 'Yes. The two walls of a box either both stay or both go, and the order of the others does not change. So every left wall that stays still has its partner behind it.' },
  ],
  related: ['largest-depth-of-brackets', 'are-the-brackets-closed-properly', 'longest-stretch-of-valid-brackets', 'remove-the-fewest-brackets'],
}
