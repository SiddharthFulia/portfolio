// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// Shoots one below the other, always to the right, at most 480, and below the last one the rest in full levels.
function deep(n) {
  const long = n < 4 ? n : Math.min(480, n >> 1), cells = [1]
  for (let i = 1; i < long; i++) cells.push(null, i % 1000 + 1)
  for (let i = long; i < n; i++) cells.push((i * 7) % 1000 + 1)
  return cells
}
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const side = (c) => (c === 0 ? 'column 0' : `column ${c}`)
// The house front: which shoot hangs at which window. `order` is the walk from the top, left part first.
function front(cells) {
  const kids = kidsOf(cells), col = [], row = [], order = []
  const walk = (i, c, r) => { if (i === null) return; col[i] = c; row[i] = r; order.push(i); walk(kids[i][0], c - 1, r + 1); walk(kids[i][1], c + 1, r + 1) }
  if (cells.length) walk(0, 0, 0)
  const low = Math.min(0, ...order.map((i) => col[i])), high = Math.max(0, ...order.map((i) => col[i])), floors = Math.max(0, ...order.map((i) => row[i])) + 1
  const names = Array.from({ length: high - low + 1 }, (_, i) => low + i)
  const inOrder = (list) => [...list].sort((a, b) => row[a] - row[b] || cells[a] - cells[b])
  const windows = (list) => list.map((i) => [row[i], col[i] - low])
  const draw = (hung, tone = {}) => ({ rows: Array.from({ length: floors }, (_, r) => names.map((c) => inOrder(hung.filter((i) => row[i] === r && col[i] === c)).map((i) => cells[i]).join(' '))), top: names, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, windows(list)])) })
  const answer = order.length ? names.map((c) => inOrder(order.filter((i) => col[i] === c)).map((i) => cells[i])) : []
  return { kids, col, row, order, names, inOrder, draw, answer, notes: (list) => Object.fromEntries(list.map((i) => [i, col[i]])) }
}

export default {
  rank: 480,
  title: 'Columns of a tree',
  known: ['vertical order traversal'],
  also: ['vertical order of a binary tree', 'nodes column by column', 'top to bottom, left to right columns'],
  level: 'medium',
  tags: ['tree', 'sorting', 'hash map', 'breadth-first search', 'depth-first search'],
  topics: ['trees', 'sorting', 'hash-tables'],
  about: 'Ivy grows down a house front, to the left and to the right. List its shoots column by column.',

  task: [
    'Ivy hangs down the front of a house like a binary tree. The first shoot hangs at a window of the top floor. From each shoot at most two others grow, both one floor lower: the `left` one at the next window to the left, the `right` one at the next window to the right. Every shoot has a tag with a number.',
    'A caretaker cuts the ivy. The ladder stands at the leftmost window with ivy first and then moves on to the right, window by window. At each place the caretaker goes from the top down.',
    'If several shoots hang at one and the same window, the one with the smaller number comes first. Return one list for each place of the ladder, with the numbers in the order of the work. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'columnsOf',
    takes: { root: { type: 'tree', label: 'Shoots, level by level', min: 1, max: 1000, upTo: 50000, most: 10 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { root: [50, 30, 60, 10, 70, 40, 20, null, null, null, 90] }, out: [[10], [30], [50, 40, 70], [60, 90], [20]], why: 'In the middle column 50 hangs on top. Two floors lower 70 and 40 share one window, so the 40 comes first.' },
    { in: { root: [8, 3, null, null, 5] }, out: [[3], [8, 5]], why: 'Left and then right again leads back to the first column, two floors lower.' },
    { in: { root: [] }, out: [], why: 'Without ivy the ladder stands nowhere.' },
  ],
  limits: [
    { is: '0 to 50,000 shoots', so: 'Going through the whole ivy again for each column gets slow if there are many columns.' },
    { is: 'At most 500 levels', so: 'A recursion has at most 500 open calls, and the columns lie between -499 and 499.', met: ({ root }) => levels(root) === 500 },
    { is: 'Numbers from 1 to 1,000', so: 'Numbers can occur more than once. Equal ones at one window can stand in any order, it looks the same.' },
  ],
  hints: [
    'Call the column of the first shoot 0. Which column does a left child have, which one a right child?',
    'Two things decide the place in the answer before the number does. Which are they, and which of them counts more?',
    'If you go through the ivy floor by floor, each column gets its shoots from the top down by itself. What is left to be put in order?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the ivy, below: column' }, front: { type: 'grid', label: 'windows of the house, above: column' } },
    *steps({ root: cells }) {
      const f = front(cells), draw = (say, tone, hung) => ({ say, tree: { cells, tone, notes: f.notes(hung) }, front: f.draw(hung, tone) })
      yield draw('Shoot 50 hangs at the top. We call its column 0.', { now: [0] }, [0])
      yield draw('One floor lower, 30 hangs one window further left, in column -1, and 60 one window further right, in column 1.', { now: [1, 2] }, [0, 1, 2])
      yield draw('30 has a right child, the 70, and 60 has a left child, the 40. Both hang at the same window, right below 50.', { now: [4, 5] }, [0, 1, 2, 4, 5])
      yield draw('10 hangs furthest to the left, 20 furthest to the right, and 90 lowest of all.', { now: [3, 6, 10] }, f.order)
      yield draw('The ladder begins on the left: first 10, then 30. In column 0 comes 50, and then 40 before 70, because 40 is smaller.', { good: [3, 1, 0, 5, 4] }, f.order)
      yield draw('Then 60 before 90, because it hangs higher, and at last 20. That makes five lists.', { good: f.order }, f.order)
    },
  },
  hidden: [
    { name: 'One shoot', in: { root: [4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Only to the left', in: { root: [1, 2, null, 3, null, 4] }, breaks: 'Code that lists the columns in the order they were found.', catches: ['Lists the columns in the order they were found'] },
    { name: 'To and fro in two columns', in: { root: [9, 7, null, null, 5, 3, null, null, 1] }, breaks: 'Code that sorts each column by number and forgets the floor.', catches: ['Sorts each column by number and forgets the floor', 'Lists the columns in the order they were found'] },
    { name: 'Two at one window, larger number left', in: { root: [5, 3, 8, null, 7, 2] }, breaks: 'Code that takes shoots at one window from left to right.', catches: ['Hangs them up in the order of a deep walk', 'Takes shoots at one window from left to right', 'Sorts each column by number and forgets the floor', 'Lists the columns in the order they were found'] },
    { name: 'Three at one window', in: { root: [1, 2, 3, 4, 5, 6, null, null, 9, 8, null, 7] }, breaks: 'Code that hangs them up in the order of a deep walk.', catches: ['Hangs them up in the order of a deep walk', 'Takes shoots at one window from left to right', 'Lists the columns in the order they were found'] },
    { name: 'Equal numbers at one window', in: { root: [1, 2, 3, null, 4, 4] }, breaks: 'Code that lists the columns in the order they were found.', catches: ['Lists the columns in the order they were found'] },
    { name: 'The left part grows far to the right', in: { root: [1, 2, 3, null, 4, null, null, null, 5, null, 6] }, breaks: 'Code that hangs them up in the order of a deep walk, or that lists the columns in the order they were found.', catches: ['Hangs them up in the order of a deep walk', 'Lists the columns in the order they were found'] },
    { name: 'Larger number higher up', in: { root: [90, 80, null, null, 10] }, breaks: 'Code that sorts each column by number and forgets the floor, or that lists the columns in the order they were found.', catches: ['Sorts each column by number and forgets the floor', 'Lists the columns in the order they were found'] },
    { name: 'Smallest and largest number', in: { root: [2, 1000, 1] }, breaks: 'Code that lists the columns in the order they were found.', catches: ['Lists the columns in the order they were found'] },
    { name: '500 levels', in: { root: [1, ...Array.from({ length: 499 }, (_, i) => [null, i + 2]).flat()] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that takes shoots at one window from left to right, or that hangs them up in the order of a deep walk.', catches: ['Hangs them up in the order of a deep walk', 'Takes shoots at one window from left to right', 'Sorts each column by number and forgets the floor', 'Lists the columns in the order they were found'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Code that takes shoots at one window from left to right, or that sorts each column by number and forgets the floor.', catches: ['Hangs them up in the order of a deep walk', 'Takes shoots at one window from left to right', 'Sorts each column by number and forgets the floor'], near: ['one-walk-per-column: python'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ root: r.tree(n, 1, n > 10 ? 1000 : 99) }),
  worst: (n) => ({ root: deep(n) }),

  approaches: [
    {
      id: 'one-walk-per-column',
      name: 'Go through the whole ivy for each column',
      time: 'O(n · w + n log n)', space: 'O(n)',
      cost: 'With w columns all n shoots are looked at w times. To that comes the sorting of the shoots that belong to the same column.',
      idea: [
        'A left child is in the column before its parent, a right child in the one after it. So a walk through the ivy can count along which column it is in. The first walk finds the leftmost and the rightmost one.',
        'Then do the work as the caretaker does it: for each column go through all shoots and pick out those that hang there. Sort them by floor, and on the same floor by number.',
      ],
      right: 'From one shoot to the next the column changes by one, so there is no empty column between the leftmost and the rightmost. Each shoot has exactly one column and is picked in exactly one of the walks. The order inside of a column is the one that the task asks for.',
      use: 'When only one certain column is wanted. For all of them the next two ways do the same in one single walk.',
      views: { tree: { type: 'tree', label: 'the ivy, below: column' }, front: { type: 'grid', label: 'windows, picked so far' } },
      *steps({ root: cells }) {
        const f = front(cells), hung = [], all = f.notes(f.order)
        let looks = 0
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { looks }, tree: { cells, tone, notes: all }, front: f.draw(hung, mark) })
        if (!cells.length) { yield draw('end', 'There is no ivy, so there is no column.'); return [] }
        looks += f.order.length
        yield draw('reach', `The first walk counts along: left is one less, right is one more. The columns go from ${f.names[0]} to ${f.names.at(-1)}.`, { pair: f.order })
        for (const c of f.names) {
          const here = f.inOrder(f.order.filter((i) => f.col[i] === c)), values = here.map((i) => cells[i])
          hung.push(...here)
          looks += f.order.length
          const tie = here.some((i, k) => k && f.row[i] === f.row[here[k - 1]])
          yield draw(['look', 'sort'], `Column ${c}: look at all ${f.order.length}, and ${values.length === 1 ? `only ${values[0]} hangs there` : `${values.length} hang there`}.${values.length === 1 ? '' : ` From the top down: ${values.join(', ')}.${tie ? ' At the same window the smaller number goes first.' : ''}`}`, { now: here, kept: hung.filter((i) => !here.includes(i)) }, { now: here })
        }
        yield draw('end', `All ${f.names.length} columns are done, after ${looks} looks at ${f.order.length} ${f.order.length === 1 ? 'shoot' : 'shoots'}.`, { good: f.order }, { good: f.order })
        return f.answer
      },
      code: {
        python: `
def columns_of(root):
    low, high = 0, -1

    def reach(node, column):
        nonlocal low, high
        if node:
            low, high = min(low, column), max(high, column)          #@ reach
            reach(node.left, column - 1)
            reach(node.right, column + 1)

    def look(node, column, row, wanted, here):
        if node:
            if column == wanted:
                here.append((row, node.value))                       #@ look
            look(node.left, column - 1, row + 1, wanted, here)
            look(node.right, column + 1, row + 1, wanted, here)

    reach(root, 0)
    columns = []
    for wanted in range(low, high + 1):
        here = []
        look(root, 0, 0, wanted, here)
        columns.append([value for _, value in sorted(here)])         #@ sort
    return columns                                                   #@ end
`,
        js: `
function columnsOf(root) {
  let low = 0, high = -1;
  function reach(node, column) {
    if (!node) return;
    low = Math.min(low, column);                                     //@ reach
    high = Math.max(high, column);                                   //@ reach
    reach(node.left, column - 1);
    reach(node.right, column + 1);
  }
  function look(node, column, row, wanted, here) {
    if (!node) return;
    if (column === wanted) here.push([row, node.value]);             //@ look
    look(node.left, column - 1, row + 1, wanted, here);
    look(node.right, column + 1, row + 1, wanted, here);
  }
  reach(root, 0);
  const columns = [];
  for (let wanted = low; wanted <= high; wanted++) {
    const here = [];
    look(root, 0, 0, wanted, here);
    here.sort((a, b) => a[0] - b[0] || a[1] - b[1]);                 //@ sort
    columns.push(here.map((entry) => entry[1]));
  }
  return columns;                                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int low, high;

  static List<List<Integer>> columnsOf(TreeNode root) {
    low = 0;
    high = -1;
    reach(root, 0);
    List<List<Integer>> columns = new ArrayList<>();
    for (int wanted = low; wanted <= high; wanted++) {
      List<int[]> here = new ArrayList<>();
      look(root, 0, 0, wanted, here);
      here.sort((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]); //@ sort
      List<Integer> values = new ArrayList<>();
      for (int[] entry : here) values.add(entry[1]);
      columns.add(values);
    }
    return columns;                                                  //@ end
  }

  static void reach(TreeNode node, int column) {
    if (node == null) return;
    low = Math.min(low, column);                                     //@ reach
    high = Math.max(high, column);                                   //@ reach
    reach(node.left, column - 1);
    reach(node.right, column + 1);
  }

  static void look(TreeNode node, int column, int row, int wanted, List<int[]> here) {
    if (node == null) return;
    if (column == wanted) here.add(new int[] {row, node.value});     //@ look
    look(node.left, column - 1, row + 1, wanted, here);
    look(node.right, column + 1, row + 1, wanted, here);
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

void reach(TreeNode* node, int column, int& low, int& high) {
  if (!node) return;
  low = min(low, column);                                            //@ reach
  high = max(high, column);                                          //@ reach
  reach(node->left, column - 1, low, high);
  reach(node->right, column + 1, low, high);
}

void look(TreeNode* node, int column, int row, int wanted, vector<pair<int, int>>& here) {
  if (!node) return;
  if (column == wanted) here.push_back({row, node->value});          //@ look
  look(node->left, column - 1, row + 1, wanted, here);
  look(node->right, column + 1, row + 1, wanted, here);
}

vector<vector<int>> columnsOf(TreeNode* root) {
  int low = 0, high = -1;
  reach(root, 0, low, high);
  vector<vector<int>> columns;
  for (int wanted = low; wanted <= high; wanted++) {
    vector<pair<int, int>> here;
    look(root, 0, 0, wanted, here);
    sort(here.begin(), here.end());                                  //@ sort
    columns.push_back({});
    for (auto& entry : here) columns.back().push_back(entry.second);
  }
  return columns;                                                    //@ end
}
`,
      },
    },
    {
      id: 'sort-all-places',
      name: 'Note the place of each shoot, then sort',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One walk notes n places, and sorting them is the largest part of the work. After that one pass cuts the sorted list into columns.',
      idea: [
        'Go through the ivy once, in any order, and note three numbers for each shoot: its column, its floor and the number on its tag.',
        'Sort these notes: first by column, for equal columns by floor, and if the floor is equal too, by number. That is the order in which the caretaker works. Now you only have to begin a new list whenever the column changes.',
      ],
      right: 'The task names three rules, one after the other: from left to right, from the top down, the smaller number first. A later rule only counts if the earlier ones do not decide. Sorting by three numbers does just that, so it does not matter in which order the shoots were noted.',
      use: 'The easiest one to get right, since the rules stand in the code as they stand in the task.',
      views: { tree: { type: 'tree', label: 'the ivy' }, notes: { type: 'grid', label: 'the notes, one column for each shoot' } },
      *steps({ root: cells }) {
        const f = front(cells), noted = [], done = []
        const table = (list, tone) => ({ rows: [list.map((i) => f.col[i]), list.map((i) => f.row[i]), list.map((i) => cells[i])], left: ['column', 'floor', 'number'], tone })
        const whole = (places) => places.flatMap((c) => [[0, c], [1, c], [2, c]])
        const draw = (at, say, tone, list, mark = {}) => ({ at, say, tree: { cells, tone }, notes: table(list, mark) })
        for (const i of f.order) {
          noted.push(i)
          yield draw('note', noted.length === 1 ? `${cells[i]} is the first shoot: column 0, floor 0. Floors are counted from the top down.` : `${cells[i]}: column ${f.col[i]}, floor ${f.row[i]}.`, { kept: noted.slice(0, -1), now: [i] }, noted, { now: whole([noted.length - 1]) })
        }
        if (!cells.length) { yield draw('end', 'There is nothing to note and nothing to sort.', {}, []); return [] }
        const sorted = [...f.order].sort((a, b) => f.col[a] - f.col[b] || f.row[a] - f.row[b] || cells[a] - cells[b])
        yield draw('sort', 'Sort the notes: by column, then by floor, then by number.', { kept: noted }, sorted, { pair: whole(sorted.map((_, c) => c)) })
        for (const c of f.names) {
          const here = sorted.map((i, k) => [i, k]).filter(([i]) => f.col[i] === c)
          yield draw(['begin', 'add'], `Column ${c} begins a new list: ${here.map(([i]) => cells[i]).join(', ')}.`, { good: [...done], now: here.map(([i]) => i) }, sorted, { good: whole(sorted.map((_, k) => k).slice(0, done.length)), now: whole(here.map(([, k]) => k)) })
          done.push(...here.map(([i]) => i))
        }
        yield draw('end', `The sorted notes gave ${f.names.length} ${f.names.length === 1 ? 'list' : 'lists'}.`, { good: done }, sorted, { good: whole(sorted.map((_, k) => k)) })
        return f.answer
      },
      code: {
        python: `
def columns_of(root):
    notes = []

    def walk(node, column, floor):
        if node:
            notes.append((column, floor, node.value))      #@ note
            walk(node.left, column - 1, floor + 1)
            walk(node.right, column + 1, floor + 1)

    walk(root, 0, 0)
    notes.sort()                                           #@ sort
    columns, last = [], None
    for column, _, value in notes:
        if column != last:
            columns.append([])                             #@ begin
            last = column
        columns[-1].append(value)                          #@ add
    return columns                                         #@ end
`,
        js: `
function columnsOf(root) {
  const notes = [];
  function walk(node, column, floor) {
    if (!node) return;
    notes.push([column, floor, node.value]);               //@ note
    walk(node.left, column - 1, floor + 1);
    walk(node.right, column + 1, floor + 1);
  }
  walk(root, 0, 0);
  notes.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);  //@ sort
  const columns = [];
  let last = null;
  for (const [column, , value] of notes) {
    if (column !== last) {
      columns.push([]);                                    //@ begin
      last = column;
    }
    columns[columns.length - 1].push(value);               //@ add
  }
  return columns;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> columnsOf(TreeNode root) {
    List<int[]> notes = new ArrayList<>();
    walk(root, 0, 0, notes);
    notes.sort((a, b) -> {
      int k = a[0] != b[0] ? 0 : a[1] != b[1] ? 1 : 2;     //@ sort
      return a[k] - b[k];                                  //@ sort
    });
    List<List<Integer>> columns = new ArrayList<>();
    int last = Integer.MIN_VALUE;
    for (int[] note : notes) {
      if (note[0] != last) columns.add(new ArrayList<>()); //@ begin
      last = note[0];
      columns.get(columns.size() - 1).add(note[2]);        //@ add
    }
    return columns;                                        //@ end
  }

  static void walk(TreeNode node, int column, int floor, List<int[]> notes) {
    if (node == null) return;
    notes.add(new int[] {column, floor, node.value});      //@ note
    walk(node.left, column - 1, floor + 1, notes);
    walk(node.right, column + 1, floor + 1, notes);
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

void walk(TreeNode* node, int column, int floor, vector<array<int, 3>>& notes) {
  if (!node) return;
  notes.push_back({column, floor, node->value});           //@ note
  walk(node->left, column - 1, floor + 1, notes);
  walk(node->right, column + 1, floor + 1, notes);
}

vector<vector<int>> columnsOf(TreeNode* root) {
  vector<array<int, 3>> notes;
  walk(root, 0, 0, notes);
  sort(notes.begin(), notes.end());                        //@ sort
  vector<vector<int>> columns;
  for (size_t i = 0; i < notes.size(); i++) {
    if (i == 0 || notes[i][0] != notes[i - 1][0]) columns.push_back({});  //@ begin
    columns.back().push_back(notes[i][2]);                 //@ add
  }
  return columns;                                          //@ end
}
`,
      },
    },
    {
      id: 'floor-by-floor',
      name: 'Go down floor by floor, sort only one floor',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each floor is sorted by itself. That is as much as sorting all at once if the lowest floor holds half of the shoots, and close to n if the ivy is narrow.',
      idea: [
        'If the shoots come floor by floor, every column gets them from the top down by itself. Then no floor has to be noted any more.',
        'Only the shoots of the same floor can hang at the same window. So put one floor in order by the numbers and hang its shoots one after the other at the end of their columns. Their children, with column − 1 and column + 1, make up the next floor.',
      ],
      right: 'Everything of a higher floor is in the lists before the next floor begins. Within a floor the smaller number is hung first, so it comes first at a shared window too. The lists of the columns are therefore sorted at any time, and they lie side by side without a gap.',
      use: 'When the ivy arrives one floor after the other, or when the columns should be right after every floor. It compares fewer pairs than a full sort.',
      views: { tree: { type: 'tree', label: 'the ivy, below: column' }, front: { type: 'grid', label: 'windows of the house, above: column' } },
      *steps({ root: cells }) {
        const f = front(cells), hung = []
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, tree: { cells, tone, notes: f.notes([...hung, ...(tone.pair ?? [])]) }, front: f.draw(hung, mark) })
        if (!cells.length) { yield draw('end', 'There is no ivy, so there is no column.'); return [] }
        let floor = [0]
        for (let r = 0; floor.length; r++) {
          const found = floor.map((i) => cells[i]), sorted = [...floor].sort((a, b) => cells[a] - cells[b]), before = [...hung]
          const moved = sorted.some((i, k) => i !== floor[k]), next = sorted.flatMap((i) => f.kids[i].filter((k) => k !== null))
          hung.push(...sorted)
          const shared = sorted.filter((i) => sorted.some((j) => j !== i && f.col[j] === f.col[i]))
          const places = shared.length ? `${and(shared.map((i) => cells[i]))} share a window in ${side(f.col[shared[0]])}, the smaller one first.` : sorted.length === 1 ? `It goes to ${side(f.col[sorted[0]])}.` : 'Each goes to its own column.'
          yield draw(['sort', 'hang', ...(next.length ? ['below'] : [])], `Floor ${r}: ${found.join(', ')}${moved ? `, by number ${and(sorted.map((i) => cells[i]))}` : ''}. ${places}${next.length || !r ? '' : ' Nothing grows below.'}`, { good: before, now: sorted, pair: next }, { good: before, now: sorted })
          floor = next
        }
        yield draw('end', `No floor is left. Read the columns from ${f.names[0]} to ${f.names.at(-1)}, each from the top down.`, { good: hung }, { good: hung })
        return f.answer
      },
      code: {
        python: `
def columns_of(root):
    columns = {}
    floor = [(root, 0)] if root else []
    while floor:
        floor.sort(key=lambda shoot: shoot[0].value)                 #@ sort
        following = []
        for node, column in floor:
            columns.setdefault(column, []).append(node.value)        #@ hang
            if node.left:
                following.append((node.left, column - 1))            #@ below
            if node.right:
                following.append((node.right, column + 1))           #@ below
        floor = following
    return [columns[c] for c in sorted(columns)]                     #@ end
`,
        js: `
function columnsOf(root) {
  const columns = new Map();
  let floor = root ? [[root, 0]] : [], low = 0;
  while (floor.length) {
    floor.sort((a, b) => a[0].value - b[0].value);                   //@ sort
    const next = [];
    for (const [node, column] of floor) {
      low = Math.min(low, column);
      if (!columns.has(column)) columns.set(column, []);
      columns.get(column).push(node.value);                          //@ hang
      if (node.left) next.push([node.left, column - 1]);             //@ below
      if (node.right) next.push([node.right, column + 1]);           //@ below
    }
    floor = next;
  }
  const all = [];
  for (let c = low; columns.has(c); c++) { all.push(columns.get(c)); }   //@ end
  return all;                                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static class Shoot {
    TreeNode node;
    int column;
    Shoot(TreeNode node, int column) { this.node = node; this.column = column; }
  }

  static List<List<Integer>> columnsOf(TreeNode root) {
    TreeMap<Integer, List<Integer>> columns = new TreeMap<>();
    List<Shoot> floor = new ArrayList<>();
    if (root != null) floor.add(new Shoot(root, 0));
    while (!floor.isEmpty()) {
      floor.sort((a, b) -> a.node.value - b.node.value);             //@ sort
      List<Shoot> next = new ArrayList<>();
      for (Shoot shoot : floor) {
        TreeNode node = shoot.node;
        int c = shoot.column;
        columns.computeIfAbsent(c, k -> new ArrayList<>()).add(node.value);  //@ hang
        if (node.left != null) next.add(new Shoot(node.left, c - 1));        //@ below
        if (node.right != null) next.add(new Shoot(node.right, c + 1));      //@ below
      }
      floor = next;
    }
    return new ArrayList<>(columns.values());                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> columnsOf(TreeNode* root) {
  using Shoot = pair<TreeNode*, int>;
  map<int, vector<int>> columns;
  vector<Shoot> floor;
  if (root) floor.push_back({root, 0});
  while (!floor.empty()) {
    sort(floor.begin(), floor.end(), [](const Shoot& a, const Shoot& b) {
      return a.first->value < b.first->value;                        //@ sort
    });
    vector<Shoot> next;
    for (auto [node, column] : floor) {
      columns[column].push_back(node->value);                        //@ hang
      if (node->left) next.push_back({node->left, column - 1});      //@ below
      if (node->right) next.push_back({node->right, column + 1});    //@ below
    }
    floor = next;
  }
  vector<vector<int>> all;
  for (auto& entry : columns) all.push_back(entry.second);           //@ end
  return all;                                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hangs them up in the order of a deep walk',
      js: `
function columnsOf(root) {
  const columns = new Map();
  const walk = (node, c) => {
    if (!node) return;
    columns.set(c, [...(columns.get(c) ?? []), node.value]);
    walk(node.left, c - 1);
    walk(node.right, c + 1);
  };
  walk(root, 0);
  return [...columns.keys()].sort((a, b) => a - b).map((c) => columns.get(c));
}
`,
    },
    {
      name: 'Takes shoots at one window from left to right',
      js: `
function columnsOf(root) {
  const columns = new Map(), waiting = root ? [[root, 0]] : [];
  for (const [node, c] of waiting) {
    columns.set(c, [...(columns.get(c) ?? []), node.value]);
    if (node.left) waiting.push([node.left, c - 1]);
    if (node.right) waiting.push([node.right, c + 1]);
  }
  return [...columns.keys()].sort((a, b) => a - b).map((c) => columns.get(c));
}
`,
    },
    {
      name: 'Sorts each column by number and forgets the floor',
      js: `
function columnsOf(root) {
  const columns = new Map();
  const walk = (node, c) => {
    if (!node) return;
    columns.set(c, [...(columns.get(c) ?? []), node.value]);
    walk(node.left, c - 1);
    walk(node.right, c + 1);
  };
  walk(root, 0);
  return [...columns.keys()].sort((a, b) => a - b).map((c) => columns.get(c).sort((a, b) => a - b));
}
`,
    },
    {
      name: 'Lists the columns in the order they were found',
      js: `
function columnsOf(root) {
  const columns = new Map();
  let floor = root ? [[root, 0]] : [];
  while (floor.length) {
    floor.sort((a, b) => a[0].value - b[0].value);
    const next = [];
    for (const [node, c] of floor) {
      if (!columns.has(c)) columns.set(c, []);
      columns.get(c).push(node.value);
      if (node.left) next.push([node.left, c - 1]);
      if (node.right) next.push([node.right, c + 1]);
    }
    floor = next;
  }
  return [...columns.values()];
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting a deep walk', text: 'A recursion goes through the whole left part first. If that part grows far to the right, it meets a deep shoot before a higher one of the same column. Note the floor, or go floor by floor.', wrong: 'Hangs them up in the order of a deep walk', shows: { root: [1, 2, 3, null, 4, null, null, null, 5] } },
    { title: 'Forgetting the shared window', text: 'A queue brings the shoots of a floor from left to right. At one window, however, the number decides, and the smaller one can come from the right side.', wrong: 'Takes shoots at one window from left to right', shows: { root: [4, 6, 7, null, 3, 2] } },
    { title: 'Sorting by number too early', text: 'The number only counts for shoots at the same window. A shoot that hangs higher comes first, however large its number is.', wrong: 'Sorts each column by number and forgets the floor', shows: { root: [9, 5, null, null, 1] } },
    { title: 'Relying on the order of the map', text: 'The answer begins with the leftmost column. Only a sorted map does so too. A plain one, as in Python or JavaScript, begins with column 0, because the first shoot hangs there. Sort the columns, or remember the smallest.', wrong: 'Lists the columns in the order they were found', shows: { root: [2, 1] } },
  ],
  questions: [
    { q: 'Can there be an empty column in between?', a: 'No. To get from one column to another the ivy has to pass each one between them, since every step goes only one window to the side. So counting on from the leftmost column is enough.' },
    { q: 'How many columns can there be?', a: 'At most as many as shoots, if all of them grow to the same side. With 500 levels it is at most 999, from -499 to 499.' },
    { q: 'What if shoots at one window should stay in order from left to right?', a: 'Then leave out the sorting. Going floor by floor with a queue gives this order by itself, and the whole takes only O(n) steps.' },
    { q: 'Do I need the sorted map?', a: 'It is short to write, but not needed. The columns follow each other without gaps, so the smallest one and a loop are enough.' },
  ],
  related: ['level-order-of-a-tree', 'view-of-a-tree-from-the-right', 'levels-in-zigzag'],
}
