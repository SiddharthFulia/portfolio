const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const sortedOnce = (lines) => [...new Set(lines)].sort((a, b) => a - b)
// The lawn from left to right: a place for each strip and for each line. The number under which a row shows a place is the answer
const lawn = (marks, tone = {}) => ({ cells: marks.flatMap((x) => ['', x]).concat(''), tone })
const table = (balls, answer, now = [], good = []) => ({ rows: [[...balls], [...answer]], top: balls.map((_, q) => q), left: ['lies at', 'number'], tone: { now: now.flatMap((q) => [[0, q], [1, q]]), good: good.map((q) => [1, q]) } })

// The search once more, with one slip in it
const slip = ({ marks = '[...new Set(lines)].sort((a, b) => a - b)', answer = 'marks[low] === x ? 2 * low + 1 : 2 * low' }) => `
function stripNumbers(lines, balls) {
  const marks = ${marks};
  return balls.map((x) => {
    let low = 0, high = marks.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (marks[mid] < x) low = mid + 1;
      else high = mid;
    }
    return ${answer};
  });
}
`

export default {
  rank: 29012,
  title: 'In which strip does a point lie',
  also: ['coordinate compression with gaps', 'locate points between lines', 'compress coordinates', 'slab of a point', 'search insert position'],
  level: 'easy',
  sections: ['binary-search', 'geometry'],
  parts: { 'offline-methods': 'grid-compression-cdq' },
  tags: ['coordinate compression', 'binary search', 'sorting'],
  topics: ['searching', 'sorting'],
  about: 'Lines across a lawn cut it into strips. Number strips and lines from left to right and say for each ball which number it lies on.',

  task: [
    'Across a very long lawn white lines are drawn. `lines[i]` says at which metre a line runs, and the list is in no special order. Some lines were drawn twice at the same metre, and those are still one line. Metres to the left of the flagpole are negative.',
    'Strips and lines get numbers from left to right. The strip to the left of all lines has the number 0, the first line 1, the strip behind it 2, the second line 3, and so on. Between two lines there is always a strip, also when they run at metre 4 and metre 5.',
    '`balls` says at which metre each ball lies. Return for each ball the number of the strip or line it lies on. So an odd number means that it lies on a line.',
  ],
  call: {
    name: 'stripNumbers',
    takes: {
      lines: { type: 'int[]', label: 'Lines, by their metre', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 6 },
      balls: { type: 'int[]', label: 'Balls, by their metre', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 7 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { lines: [9, 4, 15, 4, 10], balls: [4, 12, 0, 20, 9, 7] }, out: [1, 6, 0, 8, 3, 2], why: 'There are four different lines, at 4, 9, 10 and 15. The ball at 4 lies on the first line, which has the number 1. Three lines run to the left of the ball at 12, so it lies on strip 6.' },
    { in: { lines: [-3], balls: [-3, -8, 5] }, out: [1, 0, 2], why: 'One line has one strip on each side, 0 on the left and 2 on the right.' },
  ],
  limits: [
    { is: '1 to 200,000 lines', so: 'Sorting them once is cheap.' },
    { is: '1 to 200,000 balls', so: 'Looking at all lines for each ball would be 40 billion looks.' },
    { is: 'Metres from -1,000,000,000 to 1,000,000,000', so: 'A list with a place for every metre would be far too long.' },
  ],
  hints: [
    'A ball has k different lines to its left. Which number has the strip right behind these k lines?',
    'And if the ball lies on a line itself, how much does the number change?',
    'Sort the lines and throw out the doubles. Then k is the place at which the ball would have to be put into the list, and halving finds it.',
  ],
  asks: {
    views: { lawn: { type: 'row', label: 'strips and lines with their numbers' }, balls: { type: 'grid', look: 'table', label: 'balls, counted from 0' } },
    *steps({ lines, balls }) {
      const marks = sortedOnce(lines), answer = balls.map(() => null)
      yield { say: `Lines run at ${words(marks)}. Strips and lines are numbered from left to right, from 0 to ${2 * marks.length}.`, lawn: lawn(marks), balls: table(balls, answer) }
      for (const [q, x] of balls.entries()) {
        const k = marks.filter((m) => m < x).length, on = marks[k] === x, at = 2 * k + (on ? 1 : 0)
        answer[q] = at
        yield { say: `Ball ${q} lies at ${x}. That is ${on ? 'on a line' : k === 0 ? 'left of all lines' : k === marks.length ? 'right of all lines' : `between the lines ${marks[k - 1]} and ${marks[k]}`}, number ${at}.`, lawn: lawn(marks, { now: [at] }), balls: table(balls, answer, [q]) }
      }
    },
  },
  hidden: [
    { name: 'On the only line', in: { lines: [0], balls: [0] }, breaks: 'Treating a ball on a line like one beside it.', catches: ['Counts a line to the strip behind it'] },
    { name: 'One line drawn three times', in: { lines: [6, 6, 6], balls: [7, 6, 5] }, breaks: 'Counting doubles. Three lines at the same metre are one line, so behind it comes strip 2.', catches: ['Counts doubles'] },
    { name: 'Lines side by side', in: { lines: [4, 5, 6], balls: [7, 5] }, breaks: 'Leaving out strips in which no whole metre lies. They have their numbers all the same.', catches: ['Leaves out strips without a whole metre'] },
    { name: 'Nine before ten', in: { lines: [10, 9, 100], balls: [50, 9] }, breaks: 'Sorting numbers like words, where 10 and 100 come before 9.', catches: ['Sorts numbers like words'] },
    { name: 'Lines in no order', in: { lines: [8, 2, 5], balls: [3, 9, 1, 6] }, breaks: 'Halving a list that is not sorted.', catches: ['Does not sort the lines'] },
    { name: 'Left of the flagpole', in: { lines: [-5, 3, -20], balls: [-6, -5, -21, 0] }, breaks: 'Negative metres. The line at −20 is the first one from the left, and −5 comes after it.' },
    { name: 'From one end to the other', in: { lines: [1000000000, -1000000000], balls: [1000000000, -1000000000, 0] }, breaks: 'Making a list with a place for every metre. Two billion places do not fit.' },
    { name: 'Largest size, a line every three metres', size: 200000, make: (r, n) => { const places = range(0, Math.ceil(n / 2)).map((i) => 3 * i); return { lines: r.shuffle([...places, ...places]).slice(0, 2 * places.length - (n % 2)), balls: r.list(n, () => r.int(-5, 3 * places.length + 5)) } }, want: ({ lines: { length }, balls }) => balls.map((x) => (x < 0 ? 0 : x > 3 * (Math.ceil(length / 2) - 1) ? 2 * Math.ceil(length / 2) : x % 3 ? 2 * Math.floor(x / 3) + 2 : 2 * (x / 3) + 1)), breaks: 'Looking at all lines for each ball. Each line is there twice, and a formula gives the numbers.', catches: ['look-at-all-lines', 'Counts doubles'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Looking at all lines for each ball. That is 40 billion looks.', catches: ['look-at-all-lines', 'Does not sort the lines', 'Sorts numbers like words'] },
  ],
  random(r, size) {
    const far = size ? 1000000000 : r.pick([6, 12])
    return { lines: r.list(size ?? r.int(1, 6), () => r.int(-far, far)), balls: r.list(size ?? r.int(1, 7), () => r.int(-far, far)) }
  },
  worst: (n) => ({ lines: range(0, n).map((i) => (i * 7919) % 100003), balls: range(0, n).map((i) => (i * 104729) % 100003) }),

  approaches: [
    {
      id: 'look-at-all-lines',
      name: 'Look at all lines for each ball',
      time: 'O(n · q)', space: 'O(n)', growth: false,
      cost: 'For each of the q balls all n lines are looked at. With 200,000 of both that is 40 billion looks.',
      idea: [
        'Throw out the doubles first. Then count for each ball the lines that run to its left, and remember if one runs right under it.',
        'Each line on the left has a strip before it. So k lines on the left use up 2 · k numbers, from 0 to 2 · k − 1, and the strip behind them has the number 2 · k. If the ball lies on the next line, add 1.',
      ],
      right: 'The numbers go strip, line, strip, line from the left. The first k lines and the strips before them are k pairs, which take the numbers below 2 · k. So the number depends only on how many different lines are on the left, and on whether the ball lies on one.',
      use: 'For a handful of balls. The lines may stay in any order.',
      views: { lines: { type: 'row', label: 'lines without doubles, in any order' }, balls: { type: 'grid', look: 'table', label: 'balls, counted from 0' } },
      *steps({ lines, balls }) {
        const marks = [...new Set(lines)], answer = balls.map(() => null)
        yield { at: 'marks', say: `${lines.length} lines were drawn, at ${marks.length === lines.length ? 'different metres' : `${marks.length} different metres. Doubles are thrown out`}.`, vars: {}, lines: { cells: marks }, balls: table(balls, answer) }
        for (const [q, x] of balls.entries()) {
          const all = range(0, marks.length), left = all.filter((i) => marks[i] < x), on = all.filter((i) => marks[i] === x)
          answer[q] = 2 * left.length + on.length
          yield { at: ['ball', 'look', 'note'], say: `Ball ${q} at ${x}: ${left.length ? `${left.length === 1 ? 'the line' : 'the lines'} ${words(left.map((i) => marks[i]))} on the left` : 'no line on the left'}${on.length ? ' and one under it' : ''}. 2 · ${left.length}${on.length ? ' + 1' : ''} = ${answer[q]}.`, vars: { x, left: left.length, on: on.length }, lines: { cells: marks, tone: { pair: left, now: on } }, balls: table(balls, answer, [q]) }
        }
        yield { at: 'end', say: `Each of the ${balls.length} balls was compared with all ${marks.length} lines.`, vars: {}, lines: { cells: marks }, balls: table(balls, answer, [], range(0, balls.length)) }
        return answer
      },
      code: {
        python: `
def strip_numbers(lines, balls):
    marks = list(set(lines))                          #@ marks
    answers = []                                      #@ marks
    for x in balls:                                   #@ ball
        left = on = 0                                 #@ ball
        for mark in marks:                            #@ look
            if mark < x:                              #@ look
                left += 1
            elif mark == x:
                on = 1
        answers.append(2 * left + on)                 #@ note
    return answers                                    #@ end
`,
        js: `
function stripNumbers(lines, balls) {
  const marks = [...new Set(lines)];                  //@ marks
  const answers = [];                                 //@ marks
  for (const x of balls) {                            //@ ball
    let left = 0, on = 0;                             //@ ball
    for (const mark of marks) {                       //@ look
      if (mark < x) left++;                           //@ look
      else if (mark === x) on = 1;
    }
    answers.push(2 * left + on);                      //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] stripNumbers(int[] lines, int[] balls) {
    int[] marks = Arrays.stream(lines).distinct().toArray();  //@ marks
    int[] answers = new int[balls.length];            //@ marks
    for (int q = 0; q < balls.length; q++) {          //@ ball
      int x = balls[q], left = 0, on = 0;             //@ ball
      for (int mark : marks) {                        //@ look
        if (mark < x) left++;                         //@ look
        else if (mark == x) on = 1;
      }
      answers[q] = 2 * left + on;                     //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> stripNumbers(const vector<int>& lines, const vector<int>& balls) {
  unordered_set<int> once(lines.begin(), lines.end());  //@ marks
  vector<int> marks(once.begin(), once.end()), answers;  //@ marks
  for (int x : balls) {                               //@ ball
    int left = 0, on = 0;                             //@ ball
    for (int mark : marks) {                          //@ look
      if (mark < x) left++;                           //@ look
      else if (mark == x) on = 1;
    }
    answers.push_back(2 * left + on);                 //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'sort-and-search',
      name: 'Sort the lines and search by halving',
      time: 'O((n + q) log n)', space: 'O(n)', growth: false,
      cost: 'The n lines are sorted once. Each ball then needs about 18 looks among 200,000 lines, because each look halves what is left.',
      idea: [
        'Sort the lines and throw out the doubles. Now the lines on the left of a ball are the front part of the list, and their number is the place where this part ends.',
        'Look at the middle line. If it runs to the left of the ball, the border lies behind it, otherwise at it or before it. Half of the lines is out after each look.',
        'If the line at the border runs at the metre of the ball, the ball lies on it.',
      ],
      right: 'In the sorted list all lines left of the ball stand before all others, so there is exactly one border. Each look keeps the half in which it lies. And since every metre stands in the list once, the place of the border is the number of different lines on the left.',
      use: 'As the first step when a huge board has to become a small one: only strips and lines are left, and they can be used as the places of a table.',
      views: { marks: { type: 'row', label: 'lines, sorted and without doubles' }, lawn: { type: 'row', label: 'strips and lines with their numbers' }, balls: { type: 'grid', look: 'table', label: 'balls, counted from 0' } },
      *steps({ lines, balls }) {
        const marks = sortedOnce(lines), answer = balls.map(() => null)
        yield { at: 'marks', say: `Sorted and without doubles the lines run at ${words(marks)}. With the strips between them that makes ${2 * marks.length + 1} numbers.`, vars: {}, marks: { cells: marks }, lawn: lawn(marks), balls: table(balls, answer) }
        for (const [q, x] of balls.entries()) {
          let low = 0, high = marks.length
          const looked = []
          while (low < high) { const mid = (low + high) >> 1; looked.push(marks[mid]); if (marks[mid] < x) low = mid + 1; else high = mid }
          const on = marks[low] === x
          answer[q] = 2 * low + (on ? 1 : 0)
          yield { at: ['ball', 'search', 'note'], say: `Ball ${q} at ${x}: a look at ${words(looked)} is enough. ${low ? `${low} ${low === 1 ? 'line runs' : 'lines run'}` : 'No line runs'} on the left${on ? `, and ${x} is the next one` : ''}. 2 · ${low}${on ? ' + 1' : ''} = ${answer[q]}.`, vars: { x, low }, marks: { cells: marks, tone: { pair: range(0, low), now: on ? [low] : [] } }, lawn: lawn(marks, { now: [answer[q]] }), balls: table(balls, answer, [q]) }
        }
        yield { at: 'end', say: 'However far apart the lines are, the balls now have small numbers that follow each other.', vars: {}, marks: { cells: marks }, lawn: lawn(marks), balls: table(balls, answer, [], range(0, balls.length)) }
        return answer
      },
      code: {
        python: `
from bisect import bisect_left

def strip_numbers(lines, balls):
    marks = sorted(set(lines))                        #@ marks
    answers = []                                      #@ marks
    for x in balls:                                   #@ ball
        low = bisect_left(marks, x)                   #@ search
        on = low < len(marks) and marks[low] == x     #@ note
        answers.append(2 * low + (1 if on else 0))    #@ note
    return answers                                    #@ end
`,
        js: `
function stripNumbers(lines, balls) {
  const marks = [...new Set(lines)].sort((a, b) => a - b);  //@ marks
  const answers = [];                                 //@ marks
  for (const x of balls) {                            //@ ball
    let low = 0, high = marks.length;                 //@ search
    while (low < high) {                              //@ search
      const mid = (low + high) >> 1;                  //@ search
      if (marks[mid] < x) low = mid + 1;              //@ search
      else high = mid;
    }
    const on = marks[low] === x;                      //@ note
    answers.push(2 * low + (on ? 1 : 0));             //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] stripNumbers(int[] lines, int[] balls) {
    int[] marks = Arrays.stream(lines).sorted().distinct().toArray();  //@ marks
    int[] answers = new int[balls.length];            //@ marks
    for (int q = 0; q < balls.length; q++) {          //@ ball
      int x = balls[q], low = 0, high = marks.length;  //@ ball
      while (low < high) {                            //@ search
        int mid = (low + high) / 2;                   //@ search
        if (marks[mid] < x) low = mid + 1;            //@ search
        else high = mid;
      }
      boolean on = low < marks.length && marks[low] == x;  //@ note
      answers[q] = 2 * low + (on ? 1 : 0);            //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> stripNumbers(const vector<int>& lines, const vector<int>& balls) {
  vector<int> marks = lines, answers;                 //@ marks
  sort(marks.begin(), marks.end());                   //@ marks
  marks.erase(unique(marks.begin(), marks.end()), marks.end());  //@ marks
  for (int x : balls) {                               //@ ball
    int low = lower_bound(marks.begin(), marks.end(), x) - marks.begin();  //@ search
    bool on = low < (int)marks.size() && marks[low] == x;  //@ note
    answers.push_back(2 * low + (on ? 1 : 0));        //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts doubles', js: slip({ marks: 'lines.slice().sort((a, b) => a - b)' }) },
    { name: 'Counts a line to the strip behind it', js: slip({ answer: 'marks[low] === x ? 2 * low + 2 : 2 * low' }) },
    { name: 'Does not sort the lines', js: slip({ marks: '[...new Set(lines)]' }) },
    { name: 'Sorts numbers like words', js: slip({ marks: '[...new Set(lines)].sort()' }) },
    {
      name: 'Leaves out strips without a whole metre',
      js: `
function stripNumbers(lines, balls) {
  const marks = [...new Set(lines)].sort((a, b) => a - b), number = [];
  marks.forEach((m, i) => { number.push(i === 0 ? 1 : number[i - 1] + (m === marks[i - 1] + 1 ? 1 : 2)); });
  return balls.map((x) => {
    let low = 0, high = marks.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (marks[mid] < x) low = mid + 1;
      else high = mid;
    }
    if (marks[low] === x) return number[low];
    return low === 0 ? 0 : number[low - 1] + 1;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'The same line twice', text: 'A line that was drawn twice would get two numbers, with a strip between them that does not exist. Everything to its right is then too large by 2.', wrong: 'Counts doubles', shows: { lines: [3, 3], balls: [5] } },
    { title: 'On the line or behind it', text: 'The search tells where the ball would be put into the list, and that is the same place for a ball on a line and for one right before it. Look once more whether the line there runs at just this metre.', wrong: 'Counts a line to the strip behind it', shows: { lines: [2, 8], balls: [8] } },
    { title: 'Numbers sorted as words', text: 'In JavaScript `sort()` without a rule compares texts, and "10" comes before "9". Give it the rule `(a, b) => a - b`.', wrong: 'Sorts numbers like words', shows: { lines: [20, 3], balls: [7] } },
    { title: 'Strips that look empty', text: 'Between metre 4 and metre 5 no ball of this task can lie, and still the strip has a number. Whoever leaves it out gets smaller numbers from there on.', wrong: 'Leaves out strips without a whole metre', shows: { lines: [1, 2], balls: [6] } },
  ],
  questions: [
    { q: 'What are these numbers good for?', a: 'They make a huge board small. Between two neighbouring lines nothing changes, so one column of a table can stand for the whole strip. With 1,000 lines a board of a billion metres becomes a table of 2,001 columns.' },
    { q: 'How do I do this in two directions?', a: 'Sort upright and level lines each for itself. Every point gets a column number and a row number, in the same way and without looking at the other direction.' },
    { q: 'Could the balls be sorted as well?', a: 'Yes. With both lists sorted one pointer walks along the lines and never goes back, so no search is needed. The answers still have to go to the places where the balls stood in the list.' },
  ],
  related: ['replace-numbers-by-their-rank', 'areas-between-lines-on-a-huge-board', 'how-many-shops-are-open', 'smaller-ones-in-the-other-half'],
}
