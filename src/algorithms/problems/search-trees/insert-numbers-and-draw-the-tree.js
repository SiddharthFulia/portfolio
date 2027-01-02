const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const linesOf = (n) => (n === 1 ? 'one line' : `${n} lines`)
// A tree that grows: the numbers, for each its children on the left and on the right, and its line
const growing = () => {
  const cells = [], kids = [], line = []
  // Puts a number in, or finds it. Gives all places on the way, and whether it is new.
  const put = (number) => {
    if (!cells.length) { cells.push(number); kids.push([null, null]); line.push(1); return { way: [0], fresh: true } }
    const way = [0]
    while (cells[way.at(-1)] !== number) {
      const at = way.at(-1), side = number < cells[at] ? 0 : 1, fresh = kids[at][side] === null
      if (fresh) { kids[at][side] = cells.length; cells.push(number); kids.push([null, null]); line.push(line[at] + 1) }
      way.push(kids[at][side])
      if (fresh) return { way, fresh }
    }
    return { way, fresh: false }
  }
  const draw = (tone = {}) => ({ cells: [...cells], kids: kids.map((k) => [...k]), root: cells.length ? 0 : [], tone })
  return { cells, line, put, draw }
}

export default {
  rank: 13005,
  title: 'Insert numbers and draw the tree',
  known: ['height of a binary search tree'],
  also: ['height of a BST from insertions', 'depth of a search tree after inserting', 'build a BST and measure it'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { 'search-trees': 'insert-and-delete' },
  tags: ['tree', 'binary search', 'simulation', 'divide and conquer'],
  topics: ['bst', 'trees'],
  about: 'A pupil draws a search tree on the board, one number after the other. How many lines does the drawing take in the end?',

  task: [
    'A teacher calls out numbers, and a pupil draws a search tree with them on the board. The first number stands alone in the top line. Every later one begins at the top: if it is smaller than the number there, it goes to the left, if it is larger, to the right. It moves down like this until it finds a free place and is written there. Nothing is ever moved or wiped off.',
    'If the pupil meets the same number on the way down, it is on the board already, and nothing is written.',
    'You get the `numbers` in the order in which they are called. Each step down in the tree is a new line on the board. Return how many lines the finished drawing has.',
  ],
  call: {
    name: 'countLines',
    takes: { numbers: { type: 'int[]', label: 'Numbers, in the order called', min: 1, max: 1000000, least: 1, upTo: 1000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { numbers: [44, 17, 62, 25, 80, 31, 17] }, out: 4, why: '17 and 62 stand in the second line, 25 and 80 in the third. 31 goes past 44, 17 and 25 into the fourth. The second 17 is on the board already.' },
    { in: { numbers: [90, 70, 50, 30] }, out: 4, why: 'Each number is smaller than all before it. So each goes to the left again and again and needs a line of its own.' },
    { in: { numbers: [6, 6, 6] }, out: 1, why: 'Only the first 6 is written. It stands alone in the top line.' },
  ],
  limits: [
    { is: '1 to 1,000 numbers', so: 'Even if all of them form one long chain, there are only half a million steps down.' },
    { is: 'Each number from 1 to 1,000,000', so: 'A number may come several times. It stands on the board only once.' },
  ],
  hints: [
    'Draw the first sample on paper. What do you have to remember about a number to find the place for the next one?',
    'Where a number ends up never changes. So count the lines on its way down and keep the largest count.',
    'You can do it without a tree as well. The first number stands at the top. Which numbers go to its left, and which one of those is the first there?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'on the board' }, numbers: { type: 'row', label: 'numbers' } },
    *steps({ numbers }) {
      const t = growing(), row = (i) => ({ cells: numbers, tone: { kept: range(0, i), now: [i] } })
      t.put(44)
      yield { say: 'The first number is 44. It stands alone in the top line.', tree: t.draw({ now: [0] }), numbers: row(0) }
      t.put(17); t.put(62)
      yield { say: '17 is smaller than 44 and goes to the left. 62 is larger and goes to the right. That makes two lines.', tree: t.draw({ now: [1, 2] }), numbers: row(2) }
      t.put(25); t.put(80)
      yield { say: '25 goes left at 44 and right at 17. 80 goes right twice. Both stand in the third line.', tree: t.draw({ now: [3, 4] }), numbers: row(4) }
      const { way } = t.put(31)
      yield { say: '31 passes 44, 17 and 25. On the right of 25 is a free place, and that is a fourth line.', tree: t.draw({ now: way.slice(0, -1), good: way.slice(-1) }), numbers: row(5) }
      yield { say: 'The last 17 meets the 17 on the board, so nothing is written. The drawing has 4 lines.', tree: t.draw({ bad: [1] }), numbers: row(6) }
    },
  },
  hidden: [
    { name: 'A single number', in: { numbers: [500] }, breaks: 'Giving 0 because nobody has to step down. The number itself takes one line.' },
    { name: 'The same number in between', in: { numbers: [5, 8, 5, 5] }, breaks: 'Writing an equal number once more. Both later fives meet the 5 at the top.', catches: ['Writes equal numbers on the right'] },
    { name: 'An equal number far below', in: { numbers: [20, 10, 15, 12, 12] }, breaks: 'Looking for equal numbers only at the top. 12 is met in the fourth line.', catches: ['Writes equal numbers on the right'] },
    { name: 'A full tree', in: { numbers: [40, 20, 60, 10, 30, 50, 70] }, breaks: 'Giving each number a line of its own. Seven numbers fit into three lines.', catches: ['Counts the steps down instead of the lines', 'Sorts the numbers first', 'Goes on to the same side as at the top'] },
    { name: 'The last one stands high up', in: { numbers: [30, 10, 20, 25, 90] }, breaks: 'Taking the line of the last number. 90 stands in the second line, but 25 is in the fourth.', catches: ['Takes the line of the last number'] },
    { name: 'To and fro', in: { numbers: [1, 100, 2, 99, 3, 98] }, breaks: 'Expecting a chain to go to one side only. Here each number turns to the other side.', catches: ['Thinks that the lines fill up one by one', 'Counts the steps down instead of the lines'] },
    { name: 'The long way is on the right', in: { numbers: [10, 5, 50, 40, 45, 42] }, breaks: 'Following the left side only. The chain 50, 40, 45, 42 hangs on the right of 10.', catches: ['Thinks that the lines fill up one by one'] },
    { name: 'Smallest and largest', in: { numbers: [1000000, 1, 999999, 2, 1000000] }, breaks: 'Mistakes at the ends of the range. 1,000,000 is at the top and comes once more at the end.' },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Thinking that 1,000 numbers need ten lines. By chance the tree gets about twice as high.', catches: ['Thinks that the lines fill up one by one'] },
    { name: 'Largest size, sorted', size: 1000, make: 'worst', breaks: 'A function that calls itself for each line. Sorted numbers make one chain of 1,000, too deep for some languages.', catches: ['Thinks that the lines fill up one by one'] },
    { name: 'Largest size, many equal ones', size: 1000, make: (r, n) => ({ numbers: r.list(n, () => r.int(1, 1 + (n >> 4))) }), breaks: 'Writing equal numbers again and again. There are only about 60 different ones among the 1,000.', catches: ['Writes equal numbers on the right'] },
  ],
  random: (r, n) => ({ numbers: n === undefined ? r.ints(r.int(1, 9), 1, r.pick([6, 12, 30])) : r.ints(n, 1, n > 99 ? 1000000 : 99) }),
  worst: (n) => ({ numbers: range(1, n + 1) }),

  approaches: [
    {
      id: 'line-by-line',
      name: 'Divide the numbers, one line after the other',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'With n numbers and h lines: for each line every number that is not on the board yet is compared with the first one of its group. In the worst case h is as large as n.',
      idea: [
        'The first number stands at the top. All smaller ones end up somewhere on its left, all larger ones on its right. Both groups keep the order in which they were called.',
        'In each group the first number is the next to be written, one line further down, and it divides its group in the same way. So go down line by line until no group is left, and count the lines.',
      ],
      right: 'A number goes to the left of the top exactly if it is smaller. What happens on the left depends only on the numbers there and on their order, so this group forms a tree of its own. Equal numbers are dropped as soon as their number is written.',
      use: 'When only the shape counts and the tree itself is not needed. Sorting by dividing at a first number works in the same way.',
      views: { groups: { type: 'grid', label: 'one row for each group, the first one is written', look: 'table' }, tree: { type: 'tree', label: 'on the board' } },
      *steps({ numbers }) {
        const t = growing(), full = growing()
        for (const number of numbers) full.put(number)
        let groups = [[...numbers]], lines = 0
        const wide = numbers.length, table = (tone = {}) => ({ rows: groups.map((g) => range(0, wide).map((x) => g[x] ?? '')), tone })
        yield { at: 'begin', say: `At first all numbers are in one group, and no line is written.`, vars: { lines }, groups: table(), tree: t.draw() }
        while (groups.length) {
          lines++
          const firsts = groups.map((g) => g[0]), below = groups.flatMap((g) => [g.filter((x) => x < g[0]), g.filter((x) => x > g[0])]).filter((g) => g.length)
          for (const first of firsts) t.put(first)
          const places = (keep) => groups.flatMap((g, y) => g.flatMap((x, i) => (i && keep(x, g[0]) ? [[y, i]] : [])))
          yield { at: ['line', 'split'], say: `Line ${lines}: ${firsts.join(', ')}. ${below.length ? below.length === 1 ? 'The rest forms one group for the next line.' : `The rest is divided into ${below.length} groups, smaller and larger ones.` : 'Nothing is left to divide.'}`, vars: { lines }, groups: table({ good: groups.map((_, y) => [y, 0]), kept: places((x, first) => x < first), pair: places((x, first) => x > first), gone: places((x, first) => x === first) }), tree: t.draw({ good: firsts.map((x) => t.cells.indexOf(x)) }) }
          groups = below
        }
        yield { at: 'done', say: `No group is left. The drawing has ${linesOf(lines)}.`, vars: { lines }, groups: { rows: [range(0, wide).map(() => '')] }, tree: t.draw() }
        return lines
      },
      code: {
        python: `
def count_lines(numbers):
    groups, lines = [numbers], 0             #@ begin
    while groups:
        lines += 1                           #@ line
        below = []
        for group in groups:
            first = group[0]                 #@ split
            smaller = [number for number in group if number < first]   #@ split
            larger = [number for number in group if number > first]   #@ split
            below += [part for part in (smaller, larger) if part]
        groups = below
    return lines                             #@ done
`,
        js: `
function countLines(numbers) {
  let groups = [numbers], lines = 0;         //@ begin
  while (groups.length) {
    lines++;                                 //@ line
    const below = [];
    for (const group of groups) {
      const first = group[0];                //@ split
      const smaller = group.filter((number) => number < first);   //@ split
      const larger = group.filter((number) => number > first);   //@ split
      below.push(...[smaller, larger].filter((part) => part.length));
    }
    groups = below;
  }
  return lines;                              //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int countLines(int[] numbers) {
    List<int[]> groups = List.of(numbers);   //@ begin
    int lines = 0;                           //@ begin
    while (!groups.isEmpty()) {
      lines++;                               //@ line
      List<int[]> below = new ArrayList<>();
      for (int[] group : groups) {
        int first = group[0];                //@ split
        int[] smaller = Arrays.stream(group).filter(x -> x < first).toArray();   //@ split
        int[] larger = Arrays.stream(group).filter(x -> x > first).toArray();   //@ split
        if (smaller.length > 0) below.add(smaller);
        if (larger.length > 0) below.add(larger);
      }
      groups = below;
    }
    return lines;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countLines(const vector<int>& numbers) {
  vector<vector<int>> groups = {numbers};    //@ begin
  int lines = 0;                             //@ begin
  while (!groups.empty()) {
    lines++;                                 //@ line
    vector<vector<int>> below;
    for (const vector<int>& group : groups) {
      int first = group[0];                  //@ split
      vector<int> smaller, larger;
      for (int number : group) {
        if (number < first) smaller.push_back(number);   //@ split
        if (number > first) larger.push_back(number);   //@ split
      }
      if (!smaller.empty()) below.push_back(smaller);
      if (!larger.empty()) below.push_back(larger);
    }
    groups = below;
  }
  return lines;                              //@ done
}
`,
      },
    },
    {
      id: 'walk-down',
      name: 'Walk down with each number and count',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'With n numbers and h lines: each number takes at most h steps down. By chance h is small, about 20 for 1,000 numbers. If the numbers are sorted, h is n.',
      idea: [
        'Keep for each number on the board what hangs on its left and on its right. At first there is only the top.',
        'Each number begins at the top with line 1. As long as it has not met itself, it goes to the left or to the right and one line down. If nothing is there, it is written there, and then it has met itself.',
        'The largest line that any number has reached is the answer.',
      ],
      right: 'The walk follows the rule word by word, so each number lands where the pupil would write it. Nothing is moved later, so its line stays. And the drawing ends with the deepest line that is used.',
      use: 'The usual way to fill a search tree. It works just as well if the numbers come in one by one and nobody knows how many there will be.',
      views: { tree: { type: 'tree', label: 'on the board' }, numbers: { type: 'row', label: 'numbers' } },
      *steps({ numbers }) {
        const t = growing()
        let lines = 1
        t.put(numbers[0])
        yield { at: 'begin', say: `${numbers[0]} is the first number and stands at the top, in line 1.`, vars: { lines }, tree: t.draw({ good: [0] }), numbers: { cells: numbers, tone: { now: [0] } } }
        for (const [i, number] of numbers.entries()) {
          if (!i) continue
          const { way, fresh } = t.put(number), line = way.length, more = line > lines, passed = way.slice(0, -1).map((k) => t.cells[k])
          lines = Math.max(lines, line)
          const turns = new Set(passed.map((x) => (number < x ? 'left' : 'right')))
          yield { at: ['take', ...turns, 'most'], say: fresh ? `${number} goes ${passed.map((x) => `${number < x ? 'left' : 'right'} at ${x}`).join(', ')}. It is written in line ${line}${more ? ', the deepest one so far' : ''}.` : `${number} is on the board already, in line ${line}. Nothing is written.`, vars: { line, lines }, tree: t.draw({ now: way.slice(0, -1), [fresh ? 'good' : 'bad']: way.slice(-1) }), numbers: { cells: numbers, tone: { kept: range(0, i), now: [i] } } }
        }
        yield { at: 'done', say: `All numbers were called. The drawing has ${linesOf(lines)}.`, vars: { lines }, tree: t.draw({ good: range(0, t.cells.length).filter((k) => t.line[k] === lines) }), numbers: { cells: numbers, tone: { kept: range(0, numbers.length) } } }
        return lines
      },
      code: {
        python: `
def count_lines(numbers):
    top, lines = numbers[0], 1               #@ begin
    left, right = {}, {}                     #@ begin
    for number in numbers[1:]:
        node, line = top, 1                  #@ take
        while node != number:
            if number < node:
                node = left.setdefault(node, number)   #@ left
            else:
                node = right.setdefault(node, number)   #@ right
            line += 1
        lines = max(lines, line)             #@ most
    return lines                             #@ done
`,
        js: `
function countLines(numbers) {
  const top = numbers[0];                    //@ begin
  const left = new Map(), right = new Map(); //@ begin
  let lines = 1;                             //@ begin
  for (const number of numbers.slice(1)) {
    let node = top, line = 1;                //@ take
    while (node !== number) {
      if (number < node) {
        if (!left.has(node)) left.set(node, number);   //@ left
        node = left.get(node);               //@ left
      } else {
        if (!right.has(node)) right.set(node, number);   //@ right
        node = right.get(node);              //@ right
      }
      line++;
    }
    lines = Math.max(lines, line);           //@ most
  }
  return lines;                              //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int countLines(int[] numbers) {
    int top = numbers[0], lines = 1;         //@ begin
    Map<Integer, Integer> left = new HashMap<>();   //@ begin
    Map<Integer, Integer> right = new HashMap<>();   //@ begin
    for (int i = 1; i < numbers.length; i++) {
      int number = numbers[i], node = top, line = 1;   //@ take
      while (node != number) {
        if (number < node) {
          left.putIfAbsent(node, number);    //@ left
          node = left.get(node);             //@ left
        } else {
          right.putIfAbsent(node, number);   //@ right
          node = right.get(node);            //@ right
        }
        line++;
      }
      lines = Math.max(lines, line);         //@ most
    }
    return lines;                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int countLines(const vector<int>& numbers) {
  int top = numbers[0], lines = 1;           //@ begin
  unordered_map<int, int> left, right;       //@ begin
  for (int i = 1; i < (int) numbers.size(); i++) {
    int number = numbers[i], node = top, line = 1;   //@ take
    while (node != number) {
      if (number < node) {
        left.insert({node, number});         //@ left
        node = left[node];                   //@ left
      } else {
        right.insert({node, number});        //@ right
        node = right[node];                  //@ right
      }
      line++;
    }
    lines = max(lines, line);                //@ most
  }
  return lines;                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the steps down instead of the lines',
      js: `
function countLines(numbers) {
  const left = new Map(), right = new Map();
  let most = numbers.length > 1 ? 0 : 1;
  for (const number of numbers) {
    let node = numbers[0], steps = 0;
    while (node !== number) {
      const side = number < node ? left : right;
      if (!side.has(node)) side.set(node, number);
      node = side.get(node);
      steps++;
    }
    most = Math.max(most, steps);
  }
  return most;
}
`,
    },
    {
      name: 'Writes equal numbers on the right',
      js: `
function countLines(numbers) {
  const nodes = [];
  let most = 0;
  for (const number of numbers) {
    const fresh = { number };
    let line = 1;
    if (nodes.length) {
      let node = nodes[0];
      for (;;) {
        const side = number < node.number ? 'left' : 'right';
        line++;
        if (!node[side]) { node[side] = fresh; break; }
        node = node[side];
      }
    }
    nodes.push(fresh);
    most = Math.max(most, line);
  }
  return most;
}
`,
    },
    {
      name: 'Thinks that the lines fill up one by one',
      js: `
function countLines(numbers) {
  const count = new Set(numbers).size;
  let lines = 0;
  while (2 ** lines <= count) lines++;
  return lines;
}
`,
    },
    {
      name: 'Sorts the numbers first',
      js: `
function countLines(numbers) {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b), right = new Map();
  let most = 1;
  for (const number of sorted) {
    let node = sorted[0], line = 1;
    while (node !== number) { if (!right.has(node)) right.set(node, number); node = right.get(node); line++; }
    most = Math.max(most, line);
  }
  return most;
}
`,
    },
    {
      name: 'Takes the line of the last number',
      js: `
function countLines(numbers) {
  const left = new Map(), right = new Map();
  let line = 1;
  for (const number of numbers) {
    let node = numbers[0];
    line = 1;
    while (node !== number) {
      const side = number < node ? left : right;
      if (!side.has(node)) side.set(node, number);
      node = side.get(node);
      line++;
    }
  }
  return line;
}
`,
    },
    {
      name: 'Goes on to the same side as at the top',
      js: `
function countLines(numbers) {
  const smaller = new Set(), larger = new Set();
  for (const number of numbers) {
    if (number < numbers[0]) smaller.add(number);
    if (number > numbers[0]) larger.add(number);
  }
  return 1 + Math.max(smaller.size, larger.size);
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting steps, not lines', text: 'From the top to the fourth line there are only three steps down. Some books call that the height of the tree. Here the lines are asked for, so the top counts as one.', wrong: 'Counts the steps down instead of the lines', shows: { numbers: [8, 3] } },
    { title: 'Writing a number twice', text: 'If only "smaller" is tested and all else goes to the right, an equal number gets a place of its own. Test for equal first, then nothing is written.', wrong: 'Writes equal numbers on the right', shows: { numbers: [9, 9] } },
    { title: 'Trusting in a flat tree', text: 'A search tree is flat only if the numbers come in a good order. It does not put itself right. Three rising numbers already need three lines.', wrong: 'Thinks that the lines fill up one by one', shows: { numbers: [2, 4, 7] } },
    { title: 'Forgetting where the chain turns', text: 'Who is smaller than the top goes to the left, but after that it may go right again. So two numbers on the same side of the top can share a line.', wrong: 'Goes on to the same side as at the top', shows: { numbers: [50, 20, 10, 30] } },
  ],
  questions: [
    { q: 'How many lines are there by chance?', a: 'For 1,000 different numbers in a random order it is mostly 18 to 25. Ten lines would be enough for a perfect tree. So chance is not bad at all, but a sorted list is the worst that can come.' },
    { q: 'How do real programs avoid the long chain?', a: 'With trees that put themselves right. After each number they compare the heights on both sides and turn a few nodes. Such a tree with 1,000 numbers never needs more than 14 lines.' },
    { q: 'Can it be done faster for a very long list?', a: 'Yes. A new number always lands right below one of its two neighbours in order, namely the one that came later. With a sorted set the neighbours are found in O(log n), no matter how deep the tree is.' },
  ],
  related: ['insert-into-a-search-tree', 'depth-of-each-value-while-the-tree-grows', 'orders-that-build-the-same-search-tree', 'insert-into-a-balanced-tree'],
}
