// The left and right child of each place in the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const nodes = (n) => (n === 1 ? '1 node' : `${n} nodes`)
const grid = (rows, tone) => ({ rows, left: rows.map((_, i) => i), tone })
const lastRow = (rows) => (rows.length ? rows.at(-1).map((_, c) => [rows.length - 1, c]) : [])

export default {
  rank: 272,
  title: 'Levels in zigzag',
  known: ['boustrophedon order'],
  also: ['binary tree zigzag level order traversal', 'spiral order of a tree', 'snake order'],
  level: 'medium',
  tags: ['tree', 'breadth-first search', 'queue', 'stack'],
  topics: ['trees', 'queues', 'stacks'],
  about: 'List a binary tree row by row, the first from left to right, the next from right to left, and so on in turn.',

  task: [
    'In a greenhouse the pots hang in rows, and each pot carries up to two pots below it. A gardener waters the top row from left to right. To save the way back, she does the next row from right to left, the one after it from left to right again.',
    'You get the `root`, the only pot of the top row. Return a list for each row, with the values in the order in which the gardener comes past. An empty tree has no rows. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'zigzag',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 11 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { root: [4, 7, 2, 9, 1, null, 5, null, null, 3, 8, 6] }, out: [[4], [2, 7], [9, 1, 5], [6, 8, 3]], why: 'Rows 0 and 2 run from left to right, rows 1 and 3 from right to left.' },
    { in: { root: [1, 2, 3, null, 4] }, out: [[1], [3, 2], [4]], why: 'With a single pot in a row both directions are the same.' },
    { in: { root: [] }, out: [], why: 'Without a root there is no pot at all, so there is no row.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Turning a row costs as much as reading it, so all rows together stay within a few steps per node.' },
    { is: 'Each value between -1,000 and 1,000', so: 'Values may repeat, so an order cannot be found by comparing them.' },
  ],
  hints: [
    'First forget about the zigzag. How do you get the rows one after the other, each from left to right?',
    'Which rows have to be turned? And does it matter for the row below whether you turn the finished list or the nodes themselves?',
    'You can do without turning: before you fill a row you know how many values it has. Into which place does the first one from the left belong if the row runs backwards?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, answer: { type: 'grid', label: 'answer, one line per row' } },
    *steps({ root: cells }) {
      const rows = [[4], [2, 7], [9, 1, 5], [6, 8, 3]]
      const draw = (say, tone, list, mark = 'good') => ({ say, tree: { cells, tone }, answer: grid(list, { [mark]: lastRow(list) }) })
      yield draw('In which order does the gardener come past these pots? Row 0 is the 4 alone.', { good: [0] }, rows.slice(0, 1))
      yield draw('She stands on the right now, so row 1 goes from right to left: 2, then 7.', { kept: [0], good: [2, 1] }, rows.slice(0, 2))
      yield draw('Row 2 starts at the left again: 9, 1, 5. That the 2 came before the 7 changes nothing here.', { kept: [0, 1, 2], good: [3, 4, 6] }, rows.slice(0, 3))
      yield draw('5, 9, 1 would be wrong. She would have to jump from pot to pot.', { kept: [0, 1, 2], bad: [6, 3, 4] }, [...rows.slice(0, 2), [5, 9, 1]], 'bad')
      yield draw('Row 3 runs back: 6, 8, 3. The answer has one list for each row.', { kept: [0, 1, 2, 3, 4, 6], good: [9, 10, 11] }, rows)
    },
  },
  hidden: [
    { name: 'Only the root', in: { root: [5] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two rows', in: { root: [1, 2, 3] }, breaks: 'Code that turns the even rows instead of the odd ones.', catches: ['Turns the even rows instead of the odd ones'] },
    { name: 'All places taken, four rows', in: { root: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] }, breaks: 'Code that turns the nodes, so the row below is collected in the wrong order.', catches: ['Turns the nodes, so the row below is collected in the wrong order', 'Turns the even rows instead of the odd ones', 'Never switches back after the first turn', 'Keeps one queue and only swaps the two children in turn'] },
    { name: 'A branch to the left', in: { root: [1, 2, null, 3, null, 4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Gaps in the middle', in: { root: [1, 2, 3, 4, null, null, 5, 6, 7, 8, 9] }, breaks: 'Code that never switches back after the first turn.', catches: ['Turns the nodes, so the row below is collected in the wrong order', 'Turns the even rows instead of the odd ones', 'Never switches back after the first turn', 'Keeps one queue and only swaps the two children in turn'] },
    { name: 'Two long arms', in: { root: [0, 1, 2, 3, null, null, 4, 5, null, null, 6, 7, null, null, 8] }, breaks: 'Code that keeps one queue and only swaps the two children in turn.', catches: ['Turns the nodes, so the row below is collected in the wrong order', 'Turns the even rows instead of the odd ones', 'Never switches back after the first turn', 'Keeps one queue and only swaps the two children in turn'] },
    { name: 'Smallest and largest value', in: { root: [0, -1000, 1000] }, breaks: 'Code that turns the even rows instead of the odd ones.', catches: ['Turns the even rows instead of the odd ones'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that turns the nodes, so the row below is collected in the wrong order.', catches: ['Turns the nodes, so the row below is collected in the wrong order', 'Turns the even rows instead of the odd ones', 'Never switches back after the first turn', 'Keeps one queue and only swaps the two children in turn'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that never switches back after the first turn, or that keeps one queue and only swaps the two children in turn.', catches: ['Turns the nodes, so the row below is collected in the wrong order', 'Turns the even rows instead of the odd ones', 'Never switches back after the first turn', 'Keeps one queue and only swaps the two children in turn'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, n > 11 ? 999 : 30) }),
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => (i * 7) % 1000) }),

  approaches: [
    {
      id: 'turn-every-second',
      name: 'Read all rows, turn every second one',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every node is taken once and its two sides are looked at. Each value in a turned row moves once more. That is a fixed number of steps per node.',
      idea: [
        'Keep the nodes of one row, from left to right. Write down their values, and collect their children, also from left to right. The children are the next row.',
        'If the row has an odd number, turn its list of values before it goes into the answer. The nodes are left as they are, because the next row has to be collected from left to right.',
      ],
      right: 'The nodes of each row stand from left to right, since the row above did and every node adds its left child before its right one. So the list of values is right for the even rows, and turned round it is right for the odd ones. Turning only the values cannot disturb a later row.',
      use: 'The way that is easiest to check: it separates reading the rows from the question in which direction they run.',
      views: { tree: { type: 'tree', label: 'tree' }, answer: { type: 'grid', label: 'answer, one line per row' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), answer = [], done = []
        if (!cells.length) { yield { at: 'empty', say: 'There is no pot, so there is no row.', tree: { cells }, answer: grid([]) }; return [] }
        let row = [0]
        const draw = (at, say, tone, mark = 'good') => ({ at, say, vars: { row: answer.length - (at === 'end' ? 0 : at === 'next' ? 1 : 0) }, tree: { cells, tone: { kept: done, ...tone } }, answer: grid(answer, { [mark]: lastRow(answer) }) })
        yield draw('begin', `Every row is wanted, the odd ones from right to left. So collect the pots row by row. Row 0 is the root ${cells[0]}.`, { now: row })
        for (let n = 0; row.length; n++) {
          const values = row.map((i) => cells[i]), next = row.flatMap((i) => kids[i].filter((k) => k !== null)), odd = n % 2 === 1
          answer.push(values)
          yield { ...draw('read', `Row ${n} has ${nodes(row.length)}. From left to right ${row.length === 1 ? 'it is' : 'they are'} ${values.join(', ')}. ${odd ? '' : 'This row runs in that direction, so the list is right.'}`.trim(), { now: row }, odd ? 'now' : 'good'), vars: { row: n } }
          if (odd) {
            answer[n] = [...values].reverse()
            yield { ...draw('turn', row.length === 1 ? `Row ${n} runs backwards. With a single value there is nothing to turn.` : `Row ${n} runs from right to left. So turn its list: ${answer[n].join(', ')}. The pots in the tree stay where they are.`, { now: row }), vars: { row: n } }
          }
          done.push(...row)
          if (next.length) yield { ...draw('next', `The children of this row, again from left to right, are the next one: ${next.map((i) => cells[i]).join(', ')}.`, { pair: next }, 'kept'), vars: { row: n } }
          row = next
        }
        yield draw('end', `No pot hangs below the last row. ${answer.length === 1 ? 'One row is' : `${answer.length} rows are`} in the answer.`, {}, 'kept')
        return answer
      },
      code: {
        python: `
def zigzag(root):
    if not root:
        return []                                    #@ empty
    answer = []
    row = [root]                                     #@ begin
    while row:
        values = [node.value for node in row]        #@ read
        if len(answer) % 2 == 1:
            values.reverse()                         #@ turn
        answer.append(values)                        #@ read
        following = []
        for node in row:                             #@ next
            if node.left:                            #@ next
                following.append(node.left)          #@ next
            if node.right:                           #@ next
                following.append(node.right)         #@ next
        row = following
    return answer                                    #@ end
`,
        js: `
function zigzag(root) {
  if (!root) return [];                              //@ empty
  const answer = [];
  let row = [root];                                  //@ begin
  while (row.length > 0) {
    const values = row.map((node) => node.value);    //@ read
    if (answer.length % 2 === 1) values.reverse();   //@ turn
    answer.push(values);                             //@ read
    const next = [];
    for (const node of row) {                        //@ next
      if (node.left) next.push(node.left);           //@ next
      if (node.right) next.push(node.right);         //@ next
    }
    row = next;
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] zigzag(TreeNode root) {
    if (root == null) return new int[0][];               //@ empty
    List<int[]> answer = new ArrayList<>();
    List<TreeNode> row = List.of(root);                  //@ begin
    while (!row.isEmpty()) {
      int[] values = row.stream().mapToInt(node -> node.value).toArray();   //@ read
      if (answer.size() % 2 == 1) reverse(values);       //@ turn
      answer.add(values);                                //@ read
      List<TreeNode> next = new ArrayList<>();
      for (TreeNode node : row) {                        //@ next
        if (node.left != null) next.add(node.left);      //@ next
        if (node.right != null) next.add(node.right);    //@ next
      }
      row = next;
    }
    return answer.toArray(new int[0][]);                 //@ end
  }

  static void reverse(int[] values) {
    for (int i = 0, j = values.length - 1; i < j; i++, j--) {
      int held = values[i];
      values[i] = values[j];
      values[j] = held;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> zigzag(TreeNode* root) {
  if (!root) return {};                              //@ empty
  vector<vector<int>> answer;
  vector<TreeNode*> row = {root};                    //@ begin
  while (!row.empty()) {
    vector<int> values;
    for (TreeNode* node : row) values.push_back(node->value);   //@ read
    if (answer.size() % 2 == 1) reverse(values.begin(), values.end());   //@ turn
    answer.push_back(values);                        //@ read
    vector<TreeNode*> next;
    for (TreeNode* node : row) {                     //@ next
      if (node->left) next.push_back(node->left);    //@ next
      if (node->right) next.push_back(node->right);  //@ next
    }
    row = next;
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'two-piles',
      name: 'Two piles that turn the order by themselves',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each node goes onto a pile once and comes off once. The two piles hold parts of two neighbouring rows, never more.',
      idea: [
        'A stack is a pile: what goes on last comes off first. So whatever you put on from left to right comes off from right to left. That is just the turn that is needed.',
        'One pile, `current`, holds the row that is being read. The children go onto the other pile, `below`. When the first pile is empty, the two change places.',
        'In a row that runs to the right, put on the left child before the right one. In a row that runs to the left, the right child goes on first.',
      ],
      right: 'While a row is read from left to right, its children are put on from left to right, so they come off from right to left. While a row is read from right to left, everything is the mirror image: the children go on from right to left and come off from left to right. So each row is read against the direction of the one above it.',
      use: 'When the nodes themselves are needed in zigzag order, for instance to stop at the first one that fits. It also shows what a stack does to an order.',
      views: { tree: { type: 'tree', label: 'tree' }, current: { type: 'stack', label: 'current row' }, below: { type: 'stack', label: 'row below' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), answer = [], done = []
        if (!cells.length) { yield { at: 'empty', say: 'There is no pot, so both piles stay empty.', tree: { cells }, current: { cells: [] }, below: { cells: [] } }; return [] }
        let current = [0], below = []
        const draw = (at, say, now = [], fresh = [], values = []) => ({ at, say, vars: { row: answer.length, ...(values.length ? { values } : {}) }, tree: { cells, tone: { kept: done, pair: [...current, ...below], now } }, current: { cells: current.map((i) => cells[i]) }, below: { cells: below.map((i) => cells[i]), tone: { now: fresh } } })
        yield draw('begin', `Each row has to be read against the direction of the one above. A pile does that: what goes on last comes off first. Start with ${cells[0]} alone.`)
        while (current.length) {
          const values = [], right = answer.length % 2 === 0
          while (current.length) {
            const node = current.pop(), order = right ? kids[node] : [...kids[node]].reverse(), born = order.filter((k) => k !== null), from = below.length
            values.push(cells[node])
            below.push(...born)
            const two = born.map((k) => cells[k])
            yield draw(born.length ? ['take', right ? 'to-right' : 'to-left', 'lay'] : 'take', `Take ${cells[node]} off. ${two.length === 2 ? `This row runs to the ${right ? 'right' : 'left'}, so its ${right ? 'left' : 'right'} child ${two[0]} goes on first, then ${two[1]}.` : two.length ? `Its only child ${two[0]} goes onto the other pile.` : 'It has no children.'}`, [node], born.map((_, i) => from + i), values)
            done.push(node)
          }
          answer.push(values)
          current = below
          below = []
          if (current.length) yield draw('swap', `Row ${answer.length - 1} is ${values.join(', ')}. The piles change places. ${current.length === 1 ? `Only ${cells[current[0]]} lies there now.` : `The next row comes off from the ${right ? 'right' : 'left'}, first ${cells[current.at(-1)]}.`}`)
          else yield draw('swap', `Row ${answer.length - 1} is ${values.join(', ')}. The other pile is empty too, so this was the last row.`)
        }
        yield draw('end', `Both piles are empty. ${answer.length === 1 ? 'One row was' : `${answer.length} rows were`} read, and no list had to be turned.`)
        return answer
      },
      code: {
        python: `
def zigzag(root):
    if not root:
        return []                                #@ empty
    answer = []
    current, below = [root], []                  #@ begin
    while current:
        to_right = len(answer) % 2 == 0
        values = []
        while current:
            node = current.pop()                 #@ take
            values.append(node.value)            #@ take
            if to_right:
                children = [node.left, node.right]   #@ to-right
            else:
                children = [node.right, node.left]   #@ to-left
            below.extend(child for child in children if child)   #@ lay
        answer.append(values)                    #@ swap
        current, below = below, current          #@ swap
    return answer                                #@ end
`,
        js: `
function zigzag(root) {
  if (!root) return [];                                //@ empty
  const answer = [];
  let current = [root], below = [];                    //@ begin
  while (current.length > 0) {
    const toRight = answer.length % 2 === 0, values = [];
    while (current.length > 0) {
      const node = current.pop();                      //@ take
      values.push(node.value);                         //@ take
      const children = toRight
        ? [node.left, node.right]                      //@ to-right
        : [node.right, node.left];                     //@ to-left
      for (const child of children) {
        if (child) below.push(child);                  //@ lay
      }
    }
    answer.push(values);                               //@ swap
    [current, below] = [below, current];               //@ swap
  }
  return answer;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] zigzag(TreeNode root) {
    if (root == null) return new int[0][];                 //@ empty
    List<int[]> answer = new ArrayList<>();
    Deque<TreeNode> current = new ArrayDeque<>(), below = new ArrayDeque<>();
    current.push(root);                                    //@ begin
    while (!current.isEmpty()) {
      boolean toRight = answer.size() % 2 == 0;
      int[] values = new int[current.size()];
      for (int i = 0; i < values.length; i++) {
        TreeNode node = current.pop();                     //@ take
        values[i] = node.value;                            //@ take
        TreeNode[] children = toRight
            ? new TreeNode[] {node.left, node.right}       //@ to-right
            : new TreeNode[] {node.right, node.left};      //@ to-left
        for (TreeNode child : children) {
          if (child != null) below.push(child);            //@ lay
        }
      }
      answer.add(values);                                  //@ swap
      Deque<TreeNode> empty = current;
      current = below;                                     //@ swap
      below = empty;
    }
    return answer.toArray(new int[0][]);                   //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> zigzag(TreeNode* root) {
  if (!root) return {};                                //@ empty
  vector<vector<int>> answer;
  vector<TreeNode*> current = {root}, below;           //@ begin
  while (!current.empty()) {
    bool toRight = answer.size() % 2 == 0;
    vector<int> values;
    while (!current.empty()) {
      TreeNode* node = current.back();                 //@ take
      current.pop_back();
      values.push_back(node->value);                   //@ take
      vector<TreeNode*> children = {node->right, node->left};     //@ to-left
      if (toRight) children = {node->left, node->right};          //@ to-right
      for (TreeNode* child : children) {
        if (child) below.push_back(child);             //@ lay
      }
    }
    answer.push_back(values);                          //@ swap
    swap(current, below);                              //@ swap
  }
  return answer;                                       //@ end
}
`,
      },
    },
    {
      id: 'fill-from-the-far-end',
      name: 'Fill every second row from its far end',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each node is looked at once, and its value goes straight into its final place. The queue holds at most two neighbouring rows, half of all nodes if the tree is full.',
      idea: [
        'A queue is a waiting line, first in, first out. At the start of a row it holds exactly the nodes of that row, from left to right. So `count`, its length, says how many values the row has.',
        'Make an empty list with that many places. In a row that runs to the right, node number `i` goes into place `i`. In a row that runs to the left it goes into place `count - 1 - i`, counted from the end.',
      ],
      right: 'The nodes always come out of the line from left to right, in every row. If the row runs backwards, the first of them has to be read last, the second one last but one, and so on. This is just what the place `count - 1 - i` says. The line itself is never turned, so the next row comes in the right order too.',
      use: 'The usual solution: one walk, one queue, nothing is turned afterwards. The same trick helps wherever you know how long a list will be before you fill it.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'queue', label: 'waiting line, the front is next' }, values: { type: 'row', label: 'values of this row' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), answer = [], done = [], waiting = cells.length ? [0] : []
        if (!cells.length) { yield { at: 'empty', say: 'There is no pot, so nobody gets in line.', tree: { cells }, waiting: { cells: [] }, values: { cells: [] } }; return [] }
        let values = []
        const draw = (at, say, vars, now = [], place) => ({ at, say, vars, tree: { cells, tone: { kept: done, pair: [...waiting], now } }, waiting: { cells: waiting.map((i) => cells[i]) }, values: { cells: values.map((x) => x ?? ''), at: place === undefined ? {} : { place }, tone: { good: place === undefined ? [] : [place] } } })
        while (waiting.length) {
          const n = answer.length, count = waiting.length, back = n % 2 === 1
          values = Array(count).fill(null)
          yield draw(n ? 'count' : ['begin', 'count'], n ? `${count === 1 ? 'One pot waits' : `${count} pots wait`}, all of row ${n}. So its list gets ${count === 1 ? '1 place' : `${count} places`}. ${back ? 'It runs to the left, so fill it from the end.' : 'It runs to the right, so fill it from the front.'}` : `Each value is to go straight into its final place. Row 0 is the root ${cells[0]}. One pot waits in line, so its list has one place.`, { row: n, count })
          for (let i = 0; i < count; i++) {
            const node = waiting.shift(), place = back ? count - 1 - i : i, born = kids[node].filter((k) => k !== null)
            values[place] = cells[node]
            waiting.push(...born)
            yield draw([back ? 'backward' : 'forward', ...(born.length ? ['children'] : [])], `${cells[node]} is ${count === 1 ? 'the only one of its row' : `number ${i} from the left`}${count === 1 ? '' : back ? `. Backwards that is place ${count} - 1 - ${i} = ${place}` : `, so it goes into place ${place}`}. ${born.length ? `${born.map((k) => cells[k]).join(' and ')} ${born.length === 1 ? 'gets' : 'get'} in line.` : 'It has no children.'}`, { row: n, count, i }, [node], place)
            done.push(node)
          }
          answer.push(values)
        }
        yield draw('end', `Nobody waits any more. ${answer.length === 1 ? 'The only row is' : `All ${answer.length} rows are`} filled, each in its own direction.`, { row: answer.length })
        return answer
      },
      code: {
        python: `
from collections import deque

def zigzag(root):
    if not root:
        return []                                  #@ empty
    answer = []
    waiting = deque([root])                        #@ begin
    while waiting:
        count = len(waiting)                       #@ count
        values = [0] * count                       #@ count
        for i in range(count):
            node = waiting.popleft()
            if len(answer) % 2 == 0:
                values[i] = node.value             #@ forward
            else:
                values[count - 1 - i] = node.value   #@ backward
            if node.left:                          #@ children
                waiting.append(node.left)          #@ children
            if node.right:                         #@ children
                waiting.append(node.right)         #@ children
        answer.append(values)
    return answer                                  #@ end
`,
        js: `
function zigzag(root) {
  if (!root) return [];                            //@ empty
  const answer = [];
  let waiting = [root];                            //@ begin
  while (waiting.length > 0) {
    const count = waiting.length, next = [];       //@ count
    const values = new Array(count);               //@ count
    for (let i = 0; i < count; i++) {
      const node = waiting[i];
      if (answer.length % 2 === 0) {
        values[i] = node.value;                    //@ forward
      } else {
        values[count - 1 - i] = node.value;        //@ backward
      }
      if (node.left) next.push(node.left);         //@ children
      if (node.right) next.push(node.right);       //@ children
    }
    answer.push(values);
    waiting = next;
  }
  return answer;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] zigzag(TreeNode root) {
    if (root == null) return new int[0][];               //@ empty
    List<int[]> answer = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.add(root);                                   //@ begin
    while (!waiting.isEmpty()) {
      int count = waiting.size();                        //@ count
      int[] values = new int[count];                     //@ count
      for (int i = 0; i < count; i++) {
        TreeNode node = waiting.poll();
        if (answer.size() % 2 == 0) {
          values[i] = node.value;                        //@ forward
        } else {
          values[count - 1 - i] = node.value;            //@ backward
        }
        if (node.left != null) waiting.add(node.left);   //@ children
        if (node.right != null) waiting.add(node.right); //@ children
      }
      answer.add(values);
    }
    return answer.toArray(new int[0][]);                 //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<vector<int>> zigzag(TreeNode* root) {
  if (!root) return {};                            //@ empty
  vector<vector<int>> answer;
  queue<TreeNode*> waiting;
  waiting.push(root);                              //@ begin
  while (!waiting.empty()) {
    int count = waiting.size();                    //@ count
    vector<int> values(count);                     //@ count
    for (int i = 0; i < count; i++) {
      TreeNode* node = waiting.front();
      waiting.pop();
      if (answer.size() % 2 == 0) {
        values[i] = node->value;                   //@ forward
      } else {
        values[count - 1 - i] = node->value;       //@ backward
      }
      if (node->left) waiting.push(node->left);    //@ children
      if (node->right) waiting.push(node->right);  //@ children
    }
    answer.push_back(values);
  }
  return answer;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns the nodes, so the row below is collected in the wrong order',
      js: `
function zigzag(root) {
  const answer = [];
  let row = root ? [root] : [];
  while (row.length) {
    if (answer.length % 2 === 1) row.reverse();
    answer.push(row.map((node) => node.value));
    row = row.flatMap((node) => [node.left, node.right].filter(Boolean));
  }
  return answer;
}
`,
    },
    {
      name: 'Turns the even rows instead of the odd ones',
      js: `
function zigzag(root) {
  const answer = [];
  let row = root ? [root] : [];
  while (row.length) {
    const values = row.map((node) => node.value);
    answer.push(answer.length % 2 === 0 ? values.reverse() : values);
    row = row.flatMap((node) => [node.left, node.right].filter(Boolean));
  }
  return answer;
}
`,
    },
    {
      name: 'Never switches back after the first turn',
      js: `
function zigzag(root) {
  const answer = [];
  let row = root ? [root] : [], turned = false;
  while (row.length) {
    const values = row.map((node) => node.value);
    answer.push(turned ? values.reverse() : values);
    turned = true;
    row = row.flatMap((node) => [node.left, node.right].filter(Boolean));
  }
  return answer;
}
`,
    },
    {
      name: 'Keeps one queue and only swaps the two children in turn',
      js: `
function zigzag(root) {
  const answer = [];
  let row = root ? [root] : [];
  while (row.length) {
    const swap = answer.length % 2 === 0;
    answer.push(row.map((node) => node.value));
    row = row.flatMap((node) => (swap ? [node.right, node.left] : [node.left, node.right]).filter(Boolean));
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning the nodes and not the values', text: 'If the row of nodes itself is turned, its children are collected from the wrong end. The row below then comes out in groups that are swapped.', wrong: 'Turns the nodes, so the row below is collected in the wrong order', shows: { root: [1, 2, 3, 4, null, 5] } },
    { title: 'Starting with the wrong direction', text: 'The first turn comes at row 1, right below the root. The root is alone, so a mistake there does not show until the next row.', wrong: 'Turns the even rows instead of the odd ones', shows: { root: [1, 2, 3] } },
    { title: 'Forgetting to switch back', text: 'The direction changes at every row, not only once. Ask whether the number of the row is odd, then there is no switch that can be forgotten.', wrong: 'Never switches back after the first turn', shows: { root: [1, 2, 3, 4, 5] } },
    { title: 'Swapping only the children of each node', text: 'With a queue it is not enough to swap left and right at each node. The nodes of a row keep their order, so the groups of children do as well. The swap works only together with two stacks.', wrong: 'Keeps one queue and only swaps the two children in turn', shows: { root: [1, 2, 3, 4, null, 5] } },
  ],
  questions: [
    { q: 'What does boustrophedon mean?', a: 'It is Greek and means “as the ox turns”: a plough goes down the field and comes back in the next furrow. Some old inscriptions were written like this, one line to the right and the next one to the left.' },
    { q: 'Is it too slow to turn the lists afterwards?', a: 'No. A row with k values is turned in about k/2 swaps, so all rows together need fewer swaps than the tree has nodes.' },
    { q: 'What if the answer has to be one single list?', a: 'Add the values of each row to the same list, in their direction. You still have to know where a row begins, because the places are counted from there.' },
    { q: 'Can it be done with recursion?', a: 'Yes. Walk down with the depth, left side first, and add each value to the list of its depth: at the end in even rows, at the front in odd ones. Adding at the front needs a list that is open at both ends.' },
  ],
  related: ['level-order-of-a-tree', 'view-of-a-tree-from-the-right'],
}
