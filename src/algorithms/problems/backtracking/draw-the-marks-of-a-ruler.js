const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rulerOf = (n) => (n ? [...rulerOf(n - 1), n, ...rulerOf(n - 1)] : [])
const BARS = { type: 'row', bars: true, index: false }
// The ruler as it will be, with what is still missing left empty
const partly = (n, written) => rulerOf(n).map((length, i) => (i < written ? length : ''))

export default {
  rank: 18001,
  title: 'Draw the marks of a ruler',
  also: ['ruler sequence', 'ruler function', 'number of trailing zeros plus one'],
  level: 'easy',
  parts: { backtracking: 'recursion' },
  tags: ['recursion', 'divide and conquer', 'bit tricks'],
  topics: ['divide-conquer'],
  about: 'The longest mark in the middle, a shorter one in the middle of each half, and so on. List them from left to right.',

  task: [
    'You carve a ruler out of a wooden stick. In the middle of the stick goes a mark of length `n`. It leaves two halves, and the middle of each half gets a mark of length `n - 1`. You go on halving in this way until you have carved the marks of length 1.',
    'Return the lengths of all marks from left to right. The two ends of the stick get no mark.',
  ],
  call: {
    name: 'drawMarks',
    takes: { n: { type: 'int', label: 'Length of the longest mark', min: 1, max: 16, most: 4 } },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 3 }, out: [1, 2, 1, 3, 1, 2, 1], why: 'The 3 stands in the middle. Each half has a 2 in its middle, and the four quarters have a 1 each.' },
    { in: { n: 1 }, out: [1], why: 'One mark in the middle of the stick, and nothing is carved after the marks of length 1.' },
  ],
  limits: [
    { is: 'n from 1 to 16', so: 'Each step up doubles the number of marks and adds one. For 16 there are 65,535.' },
  ],
  hints: [
    'Draw the ruler for 3 on paper. Then cover the longest mark and everything right of it. What is left?',
    'The left half is a ruler too, only its longest mark is shorter by one. Who can draw that one for you?',
    'A function that draws nothing for length 0 needs three lines for all others: left half, mark, right half.',
  ],
  asks: {
    views: { ruler: { ...BARS, label: 'the stick with its marks' } },
    *steps({ n }) {
      const whole = rulerOf(n), from = (least) => whole.map((x) => (x >= least ? x : '')), at = (x) => range(0, whole.length).filter((i) => whole[i] === x)
      yield { say: 'The longest mark has the length 3. It goes into the middle of the stick.', ruler: { cells: from(3), tone: { now: at(3) } } }
      yield { say: 'It leaves two halves. In the middle of each comes a mark that is one shorter.', ruler: { cells: from(2), tone: { now: at(2) } } }
      yield { say: 'Now there are four parts, and each gets a 1. Then you stop, because 0 is no mark.', ruler: { cells: from(1), tone: { now: at(1) } } }
      yield { say: 'The order you carve in does not count. Return the lengths as they stand, from left to right: 1, 2, 1, 3, 1, 2, 1.', ruler: { cells: whole, tone: { good: range(0, whole.length) } } }
    },
  },
  hidden: [
    { name: 'Two lengths', in: { n: 2 }, breaks: 'Writing the mark of the middle before its left half. With one mark nobody notices, here the 2 would come first.', catches: ['Writes the mark before the left half', 'Leaves out the right half'] },
    { name: 'Four lengths', in: { n: 4 }, breaks: 'Going up to the longest mark and down again once. That gives 7 marks here, and there are 15.', catches: ['Goes up once and down once', 'Counts the ones of the place in base two'] },
    { name: 'Five lengths', in: { n: 5 }, breaks: 'Taking the number of ones of a place in base two for its length. Place 3 would get a 2, and it has a 1.', catches: ['Counts the ones of the place in base two'] },
    { name: 'Seven lengths', in: { n: 7 }, breaks: 'A left half and a mark, with nothing behind them. The list would have 7 entries where 127 are due.', catches: ['Leaves out the right half'] },
    { name: 'Ten lengths', in: { n: 10 }, breaks: 'A picture with room for a fixed number of marks. This ruler has 1,023 of them.', catches: ['Goes up once and down once'] },
    { name: 'The longest ruler', make: () => ({ n: 16 }), breaks: 'Drawing each half on its own paper and never getting to the end of it: 65,535 marks have to come out.', catches: ['Writes the mark before the left half'] },
  ],
  random: (r) => ({ n: r.int(1, 4) }),

  approaches: [
    {
      id: 'left-mark-right',
      name: 'Left half, mark, right half',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'One call for each mark and one for each empty part beside a shortest mark. For n = 16 that is 131,071 calls, but never more than 17 are open at once.',
      idea: [
        'Look at the finished ruler. Left of the longest mark stands a ruler, and right of it the same one again. Both are rulers whose longest mark is shorter by one.',
        'So say just that in code: draw the left half, write the mark, draw the right half. For the two halves the function calls itself. For length 0 it does nothing, and that is where it ends.',
      ],
      right: 'For length 0 there is no mark, and the function writes none. Now trust the function for all shorter marks. Then the first call writes everything left of the middle, after it comes the middle, and the second call writes everything right of it. That is the order from left to right, so it is right for this length as well.',
      use: 'The clearest way, and the pattern for every picture that holds smaller copies of itself. Walking through a sorted tree is the same three lines.',
      views: { ruler: { ...BARS, label: 'marks written so far' }, calls: { type: 'tree', label: 'the calls: one for each mark' } },
      *steps({ n }) {
        const size = 2 ** n - 1, lengths = range(0, size).map((v) => n - Math.floor(Math.log2(v + 1))), done = [], open = []
        let written = 0
        const below = (v) => (v < size ? [v, ...below(2 * v + 1), ...below(2 * v + 2)] : [])
        const draw = (at, say, { now = [], marks = [] } = {}) => ({ at, say, vars: { written }, ruler: { cells: partly(n, written), tone: { now: marks } }, calls: { cells: lengths, tone: { now, kept: done.filter((v) => !now.includes(v)), pair: open.filter((v) => !now.includes(v)) } } })
        const write = (v) => { done.push(v); written++ }
        function* go(v, length) {
          open.push(v)
          if (length > 1) {
            yield draw('left', v ? `The left part is a ruler too, with a ${length} in its middle. What lies left of that comes first again.` : `The ${length} belongs into the middle. But the list goes from left to right, so the left half has to be written first.`, { now: [v] })
            yield* go(2 * v + 1, length - 1)
          }
          write(v)
          yield draw(length > 1 ? 'mark' : ['stop', 'mark'], length > 1 ? `Everything left of this ${length} is written. Now the ${length} itself.` : 'This part has room for a 1 only, with nothing left or right of it. Write it.', { now: [v], marks: [written - 1] })
          open.pop()
          const right = 2 * v + 2
          if (length === 2) { open.push(v); write(right); yield draw(['right', 'mark'], 'The right part of the 2 is one more 1.', { now: [right], marks: [written - 1] }); open.pop() }
          if (length > 2) {
            const from = written, all = below(right)
            all.forEach(write)
            yield draw(['left', 'mark', 'right'], `Right of the ${length} the same is asked for as left of it. The calls do all of it again and write ${rulerOf(length - 1).join(', ')}.`, { now: all, marks: range(from, written) })
          }
        }
        yield* go(0, n)
        yield { at: 'end', say: `All ${size === 1 ? 'calls are back' : `${size} marks are written`}. The list is ready.`, vars: { written }, ruler: { cells: rulerOf(n), tone: { good: range(0, size) } }, calls: { cells: lengths, tone: { kept: done } } }
        return rulerOf(n)
      },
      code: {
        python: `
def draw_marks(n):
    marks = []

    def draw(length):
        if length == 0:           #@ stop
            return                #@ stop
        draw(length - 1)          #@ left
        marks.append(length)      #@ mark
        draw(length - 1)          #@ right

    draw(n)
    return marks                  #@ end
`,
        js: `
function drawMarks(n) {
  const marks = [];

  function draw(length) {
    if (length === 0) return;     //@ stop
    draw(length - 1);             //@ left
    marks.push(length);           //@ mark
    draw(length - 1);             //@ right
  }

  draw(n);
  return marks;                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] drawMarks(int n) {
    List<Integer> marks = new ArrayList<>();
    draw(n, marks);
    return marks.stream().mapToInt(m -> m).toArray();   //@ end
  }

  static void draw(int length, List<Integer> marks) {
    if (length == 0) return;      //@ stop
    draw(length - 1, marks);      //@ left
    marks.add(length);            //@ mark
    draw(length - 1, marks);      //@ right
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void draw(int length, vector<int>& marks) {
  if (length == 0) return;        //@ stop
  draw(length - 1, marks);        //@ left
  marks.push_back(length);        //@ mark
  draw(length - 1, marks);        //@ right
}

vector<int> drawMarks(int n) {
  vector<int> marks;
  draw(n, marks);
  return marks;                   //@ end
}
`,
      },
    },
    {
      id: 'draw-one-half-copy-it',
      name: 'Draw one half and copy it',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Only n + 1 calls. Each copies the list of the one before twice, and because the lists double, all copies together are about as long as two finished rulers.',
      idea: [
        'The two halves are equal, mark for mark. So why draw the second one? Ask for the smaller ruler once, and use it on both sides of the new mark.',
        'This time the function gives back a whole list. The ruler for 0 is an empty list, and every larger one is the half, the mark, and the half again.',
      ],
      right: 'The half that comes back is the complete ruler for a length one shorter. The task puts exactly this ruler on either side of the middle, so the three parts side by side are the ruler that was asked for. The chain of calls ends at 0, whose ruler is known without drawing.',
      use: 'When both halves are the same and a finished list is wanted anyway. Each length is worked out once, which is the thought behind remembering answers.',
      views: { half: { ...BARS, label: 'half: the ruler that came back' }, marks: { ...BARS, label: 'the new ruler' } },
      *steps({ n }) {
        const chain = range(0, n + 1).reverse()
        const size = 2 ** n - 1, fit = (list) => [...list, ...Array(size - list.length).fill('')]
        yield { at: 'half', say: `A ruler for ${n} needs the one for ${n - 1}${n > 1 ? `, and so on down to 0: ${chain.join(', ')}` : ''}. Every call waits for the next.`, vars: { calls: n + 1 }, half: { cells: fit([]) }, marks: { cells: fit([]) } }
        yield { at: 'stop', say: 'The ruler for 0 has no mark. It comes back as an empty list.', vars: {}, half: { cells: fit([]) }, marks: { cells: fit([]) } }
        for (let k = 1; k <= n; k++) {
          const half = rulerOf(k - 1), marks = rulerOf(k), m = half.length
          yield { at: 'join', say: k === 1 ? 'Nothing on the left, the 1, and nothing on the right.' : `The ruler for ${k - 1} came back. Put it down, then the ${k}, then the same ruler once more.`, vars: { n: k }, half: { cells: fit(half), tone: { pair: range(0, m) } }, marks: { cells: fit(marks), tone: { pair: [...range(0, m), ...range(m + 1, 2 * m + 1)], good: [m] } } }
        }
        yield { at: 'join', say: `That was the first call, the one for ${n}. It took ${n + 1} calls instead of ${2 ** (n + 1) - 1}.`, vars: { n }, half: { cells: fit(rulerOf(n - 1)) }, marks: { cells: rulerOf(n), tone: { good: range(0, size) } } }
        return rulerOf(n)
      },
      code: {
        python: `
def draw_marks(n):
    if n == 0:                    #@ stop
        return []                 #@ stop
    half = draw_marks(n - 1)      #@ half
    return half + [n] + half      #@ join
`,
        js: `
function drawMarks(n) {
  if (n === 0) return [];         //@ stop
  const half = drawMarks(n - 1);  //@ half
  return [...half, n, ...half];   //@ join
}
`,
        java: `
class Solution {
  static int[] drawMarks(int n) {
    if (n == 0) return new int[0];                           //@ stop
    int[] half = drawMarks(n - 1);                           //@ half
    int[] marks = new int[2 * half.length + 1];              //@ join
    System.arraycopy(half, 0, marks, 0, half.length);        //@ join
    marks[half.length] = n;                                  //@ join
    System.arraycopy(half, 0, marks, half.length + 1, half.length);   //@ join
    return marks;                                            //@ join
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> drawMarks(int n) {
  if (n == 0) return {};                                     //@ stop
  vector<int> half = drawMarks(n - 1);                       //@ half
  vector<int> marks = half;                                  //@ join
  marks.push_back(n);                                        //@ join
  marks.insert(marks.end(), half.begin(), half.end());       //@ join
  return marks;                                              //@ join
}
`,
      },
    },
    {
      id: 'halve-the-place',
      name: 'Ask the place how often it can be halved',
      time: 'O(2ⁿ)', space: 'O(1)',
      cost: 'Half of the places are odd and take no halving, a quarter take one, an eighth take two. That makes less than one halving per mark on average, and nothing is stored but the answer.',
      idea: [
        'Number the marks from 1. All marks of length 1 stand at odd places. Take them away, and the ruler for `n - 1` is left, with every mark longer by one and every place number twice as large.',
        'So a place tells its own length: halve its number as long as that leaves a whole number. Each halving makes the mark one longer.',
      ],
      right: 'An odd place has a 1, and it cannot be halved, so that fits. An even place stays when the 1s are taken away, and it then has half its number and one less in length. Undoing one halving adds one to the length again. So the number of halvings plus 1 is the length at every place.',
      use: 'When you want a single mark out of a very long ruler, or may not call a function from itself. In base two it is the number of zeros at the end of the place number, plus 1.',
      views: { places: { type: 'row', index: false, label: 'place, counted from 1' }, ruler: { ...BARS, label: 'length of the mark there' } },
      *steps({ n }) {
        const size = 2 ** n - 1, numbers = range(1, size + 1), marks = []
        const draw = (at, say, vars, tone) => ({ at, say, vars, places: { cells: numbers, tone }, ruler: { cells: partly(n, marks.length), tone } })
        yield draw('begin', `The ruler has ${size} ${size === 1 ? 'mark' : 'marks'}. Look at the numbers of the places, not at the picture.`, {}, {})
        for (const place of numbers) {
          const way = [place]
          while (way.at(-1) % 2 === 0) way.push(way.at(-1) / 2)
          const length = way.length
          marks.push(length)
          yield draw(['place', ...(length > 1 ? ['halve'] : []), 'write'], length > 1
            ? `${way.join(', ')}: place ${place} can be halved ${length === 2 ? 'once' : length === 3 ? 'twice' : `${length - 1} times`}. Its mark has the length ${length}.`
            : place === 1 ? 'Place 1 is odd and cannot be halved. Its mark has the length 1.' : `Place ${place} is odd as well: length 1.`, { place, length }, { now: [place - 1] })
        }
        yield draw('end', 'Every place knew its mark without looking at any other.', {}, { good: range(0, size) })
        return marks
      },
      code: {
        python: `
def draw_marks(n):
    marks = []                          #@ begin
    for place in range(1, 2 ** n):      #@ place
        length, rest = 1, place         #@ place
        while rest % 2 == 0:            #@ place
            rest //= 2                  #@ halve
            length += 1                 #@ halve
        marks.append(length)            #@ write
    return marks                        #@ end
`,
        js: `
function drawMarks(n) {
  const marks = [];                                //@ begin
  for (let place = 1; place < 2 ** n; place++) {   //@ place
    let length = 1, rest = place;                  //@ place
    while (rest % 2 === 0) {                       //@ place
      rest /= 2;                                   //@ halve
      length++;                                    //@ halve
    }
    marks.push(length);                            //@ write
  }
  return marks;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] drawMarks(int n) {
    int[] marks = new int[(1 << n) - 1];           //@ begin
    for (int place = 1; place < 1 << n; place++) { //@ place
      int length = 1, rest = place;                //@ place
      while (rest % 2 == 0) {                      //@ place
        rest /= 2;                                 //@ halve
        length++;                                  //@ halve
      }
      marks[place - 1] = length;                   //@ write
    }
    return marks;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> drawMarks(int n) {
  vector<int> marks;                               //@ begin
  for (int place = 1; place < 1 << n; place++) {   //@ place
    int length = 1, rest = place;                  //@ place
    while (rest % 2 == 0) {                        //@ place
      rest /= 2;                                   //@ halve
      length++;                                    //@ halve
    }
    marks.push_back(length);                       //@ write
  }
  return marks;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes the mark before the left half',
      js: `
function drawMarks(n) {
  const marks = [];
  function draw(length) {
    if (length === 0) return;
    marks.push(length);
    draw(length - 1);
    draw(length - 1);
  }
  draw(n);
  return marks;
}
`,
    },
    {
      name: 'Goes up once and down once',
      js: `
function drawMarks(n) {
  const marks = [];
  for (let length = 1; length <= n; length++) marks.push(length);
  for (let length = n - 1; length >= 1; length--) marks.push(length);
  return marks;
}
`,
    },
    {
      name: 'Leaves out the right half',
      js: `
function drawMarks(n) {
  if (n === 0) return [];
  return [...drawMarks(n - 1), n];
}
`,
    },
    {
      name: 'Counts the ones of the place in base two',
      js: `
function drawMarks(n) {
  const marks = [];
  for (let place = 1; place < 2 ** n; place++) {
    let length = 0;
    for (let rest = place; rest > 0; rest >>= 1) length += rest & 1;
    marks.push(length);
  }
  return marks;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing the mark at the wrong moment', text: 'The place of the line that writes decides the order. Before the two calls the longest mark comes first, behind them it comes last. Only between them does it land in the middle.', wrong: 'Writes the mark before the left half', shows: { n: 2 } },
    { title: 'Taking the ruler for a hill', text: 'For 1 and 2 the marks go up and down again once, and it is tempting to stop there. From 3 on there is a small hill between two longer marks, and smaller ones between those.', wrong: 'Goes up once and down once', shows: { n: 4 } },
    { title: 'Forgetting the second call', text: 'One call draws the left half only. The ruler ends with its longest mark then, and the whole right side is bare.', wrong: 'Leaves out the right half', shows: { n: 2 } },
    { title: 'Ending at 1 and doing nothing there', text: 'If the function goes back at length 1, all the shortest marks are missing. Either it stops at 0, or it writes the 1 before it goes back.' },
  ],
  questions: [
    { q: 'How can a function call itself before it is finished?', a: 'Each call gets a sheet of its own, with its own `length` and a note where to go on. The sheets lie on a pile, the newest on top. When a call is done its sheet goes away, and the one below continues behind the call.' },
    { q: 'Where else do these numbers turn up?', a: 'In the tower of disks: the disk that is moved in move number i is as large as mark number i is long. And when you count in base two, mark i says how many digits change from i - 1 to i.' },
    { q: 'Is calling the function twice not a waste?', a: 'Both halves are worked out although they are equal, so the second way is right to copy. In time it makes little difference here, because 65,535 numbers have to be written in any case.' },
    { q: 'How do I add the two long marks at the ends of a real ruler?', a: 'Write one before the first call and one behind it, outside the function that calls itself. If they stood inside, every small part would get ends of its own.' },
  ],
  related: ['move-a-tower-of-disks', 'rows-that-change-one-bit', 'rows-of-zeros-and-ones'],
}
