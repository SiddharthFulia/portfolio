// The left and right child of each place in the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levelsOf = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// A branch to the left of up to `most` nodes, below its end the rest in full levels
function deep(n, most) {
  const long = Math.min(n, most), cells = [0]
  for (let i = 1; i < long; i++) cells.push(i % 1000, null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push((i * 7) % 1000)
  return cells
}

export default {
  rank: 270,
  title: 'Walk a tree from the root down',
  known: ['preorder traversal'],
  also: ['binary tree preorder traversal', 'pre-order walk', 'node before its children'],
  level: 'easy',
  sections: ['backtracking'],
  tags: ['tree', 'recursion', 'stack', 'depth-first search'],
  topics: ['trees', 'stacks', 'graph-traversal'],
  about: 'Write the table of contents of a binary tree: every node before all that hangs below it, the left part first.',

  task: [
    'A report has chapters, a chapter has sections, a section has smaller sections. In the table of contents a heading stands before everything that belongs to it, and one chapter is complete before the next one begins.',
    'Here every heading has at most two parts, so the report is a binary tree. You get its `root`. Return the values in the order of the table of contents: first the node, then all of its left part, then all of its right part. An empty tree gives an empty list. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'contentsOf',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 11 } },
    gives: 'int[]',
  },
  examples: [
    { in: { root: [5, 2, 8, 6, null, 1, 9] }, out: [5, 2, 6, 8, 1, 9], why: 'The 6 belongs to the 2, so it comes before the 8, although the 8 stands higher up in the tree.' },
    { in: { root: [3, null, 7, 4] }, out: [3, 7, 4], why: 'The 3 has no left part, so its right part follows at once.' },
    { in: { root: [] }, out: [], why: 'A report without headings has an empty table of contents.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Each value is written down once. A list that is copied for each node would cost far more than that.' },
    { is: 'Up to 5,000 levels', so: 'Python stops with an error after 1,000 calls inside each other, so plain recursion is not enough there.', met: ({ root }) => levelsOf(root) === 5000 },
    { is: 'Each value between -1,000 and 1,000' },
  ],
  hints: [
    'What is the very first value of the answer, whatever the tree looks like? And which node comes right after it?',
    'When the left part of a node is written down completely, you need its right child. Where did you see it, and how do you find it again?',
    'Keep the nodes that still have to wait. The one you noted last is needed first. What kind of list is that?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, answer: { type: 'row', label: 'answer', index: false } },
    *steps({ root: cells }) {
      const all = [5, 2, 6, 8, 1, 9], draw = (say, tone, n, mark = 'good') => ({ say, tree: { cells, tone }, answer: { cells: all.slice(0, n), tone: { [mark]: all.slice(0, n).map((_, i) => i) } } })
      yield draw('Write a table of contents for this tree: a heading first, then everything below it.', {}, 0)
      yield draw('The 5 is above all others, so it comes first.', { good: [0] }, 1)
      yield draw('Its left part is the 2 with the 6 below. The 2 comes before the 6.', { good: [0, 1, 3] }, 3)
      yield draw('Writing the 8 right after the 2 would be wrong: the part of the 2 has to be complete first.', { good: [0, 1], bad: [2], pair: [3] }, 2)
      yield draw('After the left part of the 5 comes its right part: the 8, then the 1 and the 9 that hang below it.', { kept: [0, 1, 3], good: [2, 5, 6] }, 6)
    },
  },
  hidden: [
    { name: 'Only the root', in: { root: [5] }, breaks: 'Code that goes on to a child without looking whether there is one.' },
    { name: 'A branch to the left', in: { root: [1, 2, null, 3, null, 4] }, breaks: 'Code that writes a node down only after its left part.', catches: ['Writes a node down only after its left part'] },
    { name: 'A branch to the right', in: { root: [1, null, 2, null, 3, null, 4] }, breaks: 'Code that stops as soon as there is no left child.' },
    { name: 'A zigzag', in: { root: [1, 2, null, null, 3, 4, null, null, 5] }, breaks: 'Code that writes a node down only after its left part.', catches: ['Writes a node down only after its left part'] },
    { name: 'Equal values', in: { root: [2, 2, 1, 1, 2] }, breaks: 'Code that reads the tree level by level.', catches: ['Puts the left child on first, so the right part comes out first', 'Reads the tree level by level', 'Writes a node down only after its left part'] },
    { name: 'All places taken', in: { root: [1, 2, 3, 4, 5, 6, 7] }, breaks: 'Code that puts the left child on first, so the right part comes out first.', catches: ['Puts the left child on first, so the right part comes out first', 'Reads the tree level by level', 'Writes a node down only after its left part'] },
    { name: 'Values as in a search tree', in: { root: [40, 20, 60, 10, 30, 50, 70] }, breaks: 'Code that reads the tree level by level.', catches: ['Puts the left child on first, so the right part comes out first', 'Reads the tree level by level', 'Writes a node down only after its left part'] },
    { name: 'Smallest and largest value', in: { root: [0, 1000, -1000] }, breaks: 'Code that puts the left child on first, so the right part comes out first.', catches: ['Puts the left child on first, so the right part comes out first', 'Writes a node down only after its left part'] },
    { name: '800 levels to the left', in: { root: deep(800, 800) }, breaks: 'Code that writes a node down only after its left part.', catches: ['Writes a node down only after its left part'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that reads the tree level by level.', catches: ['Puts the left child on first, so the right part comes out first', 'Reads the tree level by level', 'Writes a node down only after its left part'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Node, left part, right part” runs out of memory here in Python.', catches: ['recursion: python', 'Puts the left child on first, so the right part comes out first', 'Reads the tree level by level', 'Writes a node down only after its left part'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, n > 11 ? 999 : 30) }),
  worst: (n) => ({ root: deep(n, 4984) }),

  approaches: [
    {
      id: 'recursion',
      name: 'Node, left part, right part',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is entered once and left once. As many calls are open at the same time as the tree is deep, h.',
      idea: [
        'The task describes the solution: write down the node, then do the same with everything on its left, then with everything on its right.',
        'Each part is a smaller tree. The function calls itself for it, which is called recursion. A side where nothing hangs adds nothing to the list.',
      ],
      right: 'The function writes a node before it calls itself for the two sides, so every node comes before all nodes below it. And it returns from the left side only when that side is complete. So nothing from the right side can come in between. This holds at the root and in the same way at every node below it.',
      use: 'For every tree that is not extremely deep. Three lines, and by moving one of them you get the other two orders.',
      views: { tree: { type: 'tree', label: 'tree' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], open = []
        const draw = (at, say, now, next) => ({ at, say, tree: { cells, tone: { good: done, kept: open.filter((i) => i !== now), pair: next === undefined ? [] : [next], now: now === undefined ? [] : [now] } }, result: { cells: result, tone: { good: [at].flat().includes('write') ? [result.length - 1] : [] } } })
        function* walk(i) {
          const [l, r] = kids[i], x = cells[i]
          result.push(x); open.push(i)
          const why = i === 0 ? `Each node has to come before everything below it, so begin with the root ${x}` : `Write down ${x} before anything below it`
          yield draw(l === null ? 'write' : ['write', 'left'], `${why}. ${l !== null ? `Then comes its whole left part, from ${cells[l]} on.` : r !== null ? 'Nothing hangs on its left.' : 'It has no parts, so it is complete.'}`, i, l ?? undefined)
          if (l !== null) yield* walk(l)
          if (r !== null) {
            yield draw('right', `${l === null ? `So the right part of ${x} is next` : `The left part of ${x} is complete. Only now comes its right part`}, from ${cells[r]} on.`, i, r)
            yield* walk(r)
          }
          open.pop(); done.push(i)
        }
        if (cells.length) yield* walk(0)
        yield draw('end', cells.length ? `Both parts of the root are complete, so the list is too: ${result.length > 12 ? `${result.length} values` : result.join(', ')}.` : 'The tree is empty, and so is the list.')
        return result
      },
      code: {
        python: `
def contents_of(root):
    result = []

    def walk(node):
        if not node:
            return
        result.append(node.value)  #@ write
        walk(node.left)            #@ left
        walk(node.right)           #@ right

    walk(root)
    return result                  #@ end
`,
        js: `
function contentsOf(root) {
  const result = [];

  function walk(node) {
    if (!node) return;
    result.push(node.value);  //@ write
    walk(node.left);          //@ left
    walk(node.right);         //@ right
  }

  walk(root);
  return result;              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] contentsOf(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    walk(root, result);
    return result.stream().mapToInt(x -> x).toArray();  //@ end
  }

  static void walk(TreeNode node, List<Integer> result) {
    if (node == null) return;
    result.add(node.value);                             //@ write
    walk(node.left, result);                            //@ left
    walk(node.right, result);                           //@ right
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(TreeNode* node, vector<int>& result) {
  if (!node) return;
  result.push_back(node->value);  //@ write
  walk(node->left, result);       //@ left
  walk(node->right, result);      //@ right
}

vector<int> contentsOf(TreeNode* root) {
  vector<int> result;
  walk(root, result);
  return result;                  //@ end
}
`,
      },
    },
    {
      id: 'own-stack',
      name: 'A pile of nodes, the right child goes on first',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is put onto the pile once and taken off once. For every level above the current node at most one right child is waiting, so the pile stays as small as the tree is deep.',
      idea: [
        'What has to be remembered during the walk are the parts that wait for their turn. Keep them in a stack: a pile on which only the top one can be reached. What was put on last comes off first.',
        'Take the top node off and write it down. Then put its children on the pile, the right one first and the left one after it. So the left one lies on top and is the next to come off.',
      ],
      right: 'After a node is taken off, its left part lies on top of its right part, and both lie on top of everything that was waiting before. What lies deeper is not touched until all above it is gone. So the whole left part is written down before the right child is reached, and both before anything older. That is the order asked for.',
      use: 'When the tree can be deeper than the language allows calls inside each other, or when you want to pause the walk and go on later.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'stack', label: 'pile of waiting nodes' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], waiting = cells.length ? [0] : []
        const draw = (at, say, now, fresh = []) => ({ at, say, tree: { cells, tone: { good: done, pair: [...waiting], now: now === undefined ? [] : [now] } }, waiting: { cells: waiting.map((i) => cells[i]), tone: { now: fresh } }, result: { cells: result, tone: { good: at === 'take' ? [result.length - 1] : [] } } })
        if (cells.length) yield draw('begin', `Every node is to come before what hangs below it. The pile holds the nodes that still wait, the next one on top. At first that is only the root ${cells[0]}.`, undefined, [0])
        while (waiting.length) {
          const node = waiting.pop(), [l, r] = kids[node], x = cells[node]
          result.push(x); done.push(node)
          const top = waiting.at(-1)
          yield draw('take', `Take ${x} off the top and write it down. ${l !== null || r !== null ? 'Now its parts have to be remembered.' : top === undefined ? 'It has nothing below it, and the pile is empty.' : `It has nothing below it, so ${cells[top]} is on top again.`}`, node)
          if (r !== null) waiting.push(r)
          if (l !== null) waiting.push(l)
          const n = waiting.length
          if (l !== null && r !== null) yield draw(['right', 'left'], `Put on the right child ${cells[r]} first, then the left child ${cells[l]}. So ${cells[l]} lies on top and comes off before ${cells[r]}.`, node, [n - 2, n - 1])
          else if (l !== null || r !== null) yield draw(l !== null ? 'left' : 'right', `${x} has only one child, ${cells[l ?? r]}. It goes on top${n > 1 ? `, so it comes before ${cells[waiting[n - 2]]}, which has to wait` : ''}.`, node, [n - 1])
        }
        yield draw('end', cells.length ? `The pile is empty, so no part is missing. The list has ${result.length === 1 ? 'one value' : `all ${result.length} values`}.` : 'The tree is empty, so there is nothing to put on the pile.')
        return result
      },
      code: {
        python: `
def contents_of(root):
    result = []
    waiting = [root] if root else []       #@ begin
    while waiting:
        node = waiting.pop()               #@ take
        result.append(node.value)          #@ take
        if node.right:
            waiting.append(node.right)     #@ right
        if node.left:
            waiting.append(node.left)      #@ left
    return result                          #@ end
`,
        js: `
function contentsOf(root) {
  const result = [];
  const waiting = root ? [root] : [];             //@ begin
  while (waiting.length > 0) {
    const node = waiting.pop();                   //@ take
    result.push(node.value);                      //@ take
    if (node.right) waiting.push(node.right);     //@ right
    if (node.left) waiting.push(node.left);       //@ left
  }
  return result;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] contentsOf(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    if (root != null) waiting.push(root);               //@ begin
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();                    //@ take
      result.add(node.value);                           //@ take
      if (node.right != null) waiting.push(node.right); //@ right
      if (node.left != null) waiting.push(node.left);   //@ left
    }
    return result.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> contentsOf(TreeNode* root) {
  vector<int> result;
  vector<TreeNode*> waiting;
  if (root) waiting.push_back(root);                 //@ begin
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();                 //@ take
    waiting.pop_back();
    result.push_back(node->value);                   //@ take
    if (node->right) waiting.push_back(node->right); //@ right
    if (node->left) waiting.push_back(node->left);   //@ left
  }
  return result;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the left child on first, so the right part comes out first',
      js: `
function contentsOf(root) {
  const result = [], waiting = root ? [root] : [];
  while (waiting.length) {
    const node = waiting.pop();
    result.push(node.value);
    if (node.left) waiting.push(node.left);
    if (node.right) waiting.push(node.right);
  }
  return result;
}
`,
    },
    {
      name: 'Reads the tree level by level',
      js: `
function contentsOf(root) {
  const waiting = root ? [root] : [];
  for (const node of waiting) {
    if (node.left) waiting.push(node.left);
    if (node.right) waiting.push(node.right);
  }
  return waiting.map((node) => node.value);
}
`,
    },
    {
      name: 'Writes a node down only after its left part',
      js: `
function contentsOf(root) {
  const result = [];
  const walk = (node) => {
    if (!node) return;
    walk(node.left);
    result.push(node.value);
    walk(node.right);
  };
  walk(root);
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the children on the pile in reading order', text: 'What goes onto a stack first comes off last. If the left child goes on first, the right part is written before the left one.', wrong: 'Puts the left child on first, so the right part comes out first', shows: { root: [1, 2, 3] } },
    { title: 'Using a queue', text: 'A queue hands out the oldest node first. Then all chapters come before all sections, and that is the order level by level.', wrong: 'Reads the tree level by level', shows: { root: [1, 2, 3, 4] } },
    { title: 'Writing the node between its two parts', text: 'Moving the line that writes by one place gives another order, called inorder. A heading would then stand after its first section.', wrong: 'Writes a node down only after its left part', shows: { root: [1, 2] } },
    { title: 'Joining lists at every node', text: 'It looks neat to return the node, the left list and the right list as one new list. But in a deep tree the values at the bottom are copied once per level, so 5,000 levels cost millions of copies.' },
  ],
  questions: [
    { q: 'What is this order good for?', a: 'For everything in which the parent must exist before its children: copying a tree, printing folders with their contents, storing a tree in a file. With a sign for every empty place the tree can be drawn again from the list.' },
    { q: 'How does it differ from the other two orders?', a: 'Only in the moment at which the node itself is written. Before both parts is preorder, between them is inorder, after both of them is postorder. The way through the tree is the same all three times.' },
    { q: 'Does the pile have to hold the left child at all?', a: 'No. It would come off again at once, so you can step to it directly and put only right children onto the pile. That saves half of the work on the pile, but the order stays the same.' },
    { q: 'Can the tree be rebuilt from this list alone?', a: 'Not without more information, because it does not say where a left part ends. If all values are different, the inorder list helps: there the root stands between its two parts.' },
  ],
  related: ['inorder-walk-of-a-tree', 'level-order-of-a-tree', 'are-two-trees-the-same'],
}
