// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const branch = (n) => { const out = [0]; for (let i = 1; i < n; i++) out.push(i % 1000, null); if (n > 1) out.pop(); return out }

export default {
  rank: 61,
  title: 'Walk a tree left, root, right',
  known: ['inorder traversal', 'Morris traversal'],
  also: ['binary tree inorder traversal', 'read a tree from left to right', 'in-order walk'],
  level: 'easy',
  sections: ['search-trees'],
  tags: ['tree', 'recursion', 'stack', 'depth-first search'],
  topics: ['trees', 'stacks', 'bst'],
  about: 'List the values of a binary tree so that each node comes after its left part and before its right part.',

  task: [
    'Give each node of a binary tree a column of its own, with its whole left part on the left of it and its whole right part on the right. Now read the values from left to right. That is the order asked for.',
    'You get the `root`. Return the values in this order: for every node first all of its left part, then the node, then all of its right part. An empty tree gives an empty list. When you are done, the tree has to be the same as before. The tests look at that too. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'valuesInOrder',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 50000, most: 11, stays: true } },
    gives: 'int[]',
  },
  examples: [
    { in: { root: [7, 3, 9, 5, 1, 4] }, out: [5, 3, 1, 7, 4, 9], why: 'The 3 comes between its children 5 and 1. The 7 comes when 5, 3 and 1 are through, and the 4 comes before its parent 9.' },
    { in: { root: [2, null, 6, 8] }, out: [2, 8, 6], why: 'The 2 has no left part, so it comes at once. The 8 is on the left of the 6.' },
    { in: { root: [] }, out: [], why: 'There is no node, so there is nothing to read.' },
  ],
  limits: [
    { is: '0 to 50,000 nodes', so: 'Every node is written down once, so there is no way around 50,000 steps.' },
    { is: 'The tree may be a single branch, 50,000 levels deep', so: 'A recursion breaks there: Python allows 1,000 open calls, JavaScript in a browser about 10,000.', met: ({ root }) => root.length === 99998 },
  ],
  hints: [
    'Which node of the whole tree has to be written down first? How do you get there from the root?',
    'On the way to the left you pass nodes that are not due yet. In which order will you need them again?',
    'After a node has been written down, its right part follows. Which of the nodes in there comes first? Ask the same thing as at the root.',
  ],
  asks: {
    views: { tree: { type: 'graph', label: 'tree, and below it the line' } },
    *steps({ root: cells }) {
      // Each node has a column of its own, so its value falls straight down onto its place on the line
      const order = [3, 1, 4, 0, 5, 2], depth = [0, 1, 1, 2, 2, 2], n = order.length
      const pos = [...depth.map((d, i) => [order.indexOf(i), d]), ...order.map((_, p) => [p, 3])]
      const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], ...order.slice(1).map((_, p) => [n + p, n + p + 1])]
      const draw = (say, tone, fallen) => {
        const falls = order.slice(0, fallen).map((i, p) => [i, n + p])
        return { say, tree: { nodes: [...cells, ...order.map((i, p) => (p < fallen ? cells[i] : ''))], edges: [...edges, ...falls], pos, tone, paths: { good: falls } } }
      }
      const line = (from, to) => order.slice(from, to).map((_, p) => n + from + p)
      yield draw('A binary tree. Each node has a column of its own, and in it a place on the line below.', {}, 0)
      yield draw('Let the values fall straight down. 5, 3 and 1 stand on the left of the root, so they land before the 7.', { good: [3, 1, 4, ...line(0, 3)] }, 3)
      yield draw('The 3 lands between its two children: after the 5 on its left, before the 1 on its right.', { pair: [3, 4, n, n + 2], good: [1, n + 1] }, 3)
      yield draw('Then the root 7, and then the right part. There the 4 hangs on the left of the 9 and lands first.', { kept: [3, 1, 4, ...line(0, 3)], good: [0, 5, 2, ...line(3, 6)] }, 6)
      yield draw('The line from left to right is the answer. Writing 7 first, only because it stands on top, would be another order.', { bad: [0], good: line(0, 6) }, 6)
    },
  },
  hidden: [
    { name: 'Only the root', in: { root: [5] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'A branch to the right', in: { root: [1, null, 2, null, 3, null, 4] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'A zigzag', in: { root: [1, 2, null, null, 3, 4, null, null, 5] }, breaks: 'Code that does not go left again below a right child.', catches: ['Writes a node down before its left part', 'Sorts the values', 'Leaves the borrowed arrows in the tree', 'Does not go left again below a right child'] },
    { name: 'Values as in a search tree', in: { root: [40, 20, 60, 10, 30, 50, 70] }, breaks: 'Code that writes a node down before its left part.', catches: ['Writes a node down before its left part', 'Leaves the borrowed arrows in the tree', 'Does not go left again below a right child'] },
    { name: 'Equal values', in: { root: [2, 2, 1, 1, 2] }, breaks: 'Code that sorts the values.', catches: ['Writes a node down before its left part', 'Sorts the values', 'Leaves the borrowed arrows in the tree'] },
    { name: 'A left child far on the right', in: { root: [1, null, 2, null, 3, 4, 5, 6] }, breaks: 'Code that leaves the borrowed arrows in the tree.', catches: ['Writes a node down before its left part', 'Sorts the values', 'Leaves the borrowed arrows in the tree', 'Does not go left again below a right child'] },
    { name: 'Smallest and largest value', in: { root: [0, 1000, -1000] }, breaks: 'Code that sorts the values, or that writes a node down before its left part.', catches: ['Writes a node down before its left part', 'Sorts the values', 'Leaves the borrowed arrows in the tree'] },
    { name: '700 levels to the left', in: { root: branch(700) }, breaks: 'Code that leaves the borrowed arrows in the tree, or that sorts the values.', catches: ['Writes a node down before its left part', 'Sorts the values', 'Leaves the borrowed arrows in the tree'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that does not go left again below a right child, or that writes a node down before its left part.', catches: ['Writes a node down before its left part', 'Sorts the values', 'Leaves the borrowed arrows in the tree', 'Does not go left again below a right child'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Left part, node, right part” runs out of memory here in Python.', catches: ['recursion: python', 'Writes a node down before its left part', 'Sorts the values', 'Leaves the borrowed arrows in the tree'], near: ['recursion: js'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, n > 11 ? 999 : 30) }),
  worst: (n) => ({ root: branch(n) }),

  approaches: [
    {
      id: 'recursion',
      name: 'Left part, node, right part',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is entered and left once. As many calls are open as the tree is deep, h.',
      idea: [
        'The rule already says how to do it: first list the left part, then write down the node, then list the right part.',
        'Both parts are trees themselves and follow the same rule. So `walk` calls itself for the left part. Meanwhile the call for the node stays open, and when the left part is through, it goes on with its next line. An empty part adds nothing.',
      ],
      right: 'If the call lists smaller trees in the right order, it does so for this one too: all of the left part stands before the node and all of the right part behind it. The smallest tree is the empty one, and its list is empty.',
      use: 'The one to learn by heart. Swap the three lines and you get the other two orders: node first, or node last.',
      views: { tree: { type: 'tree', label: 'tree' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], open = []
        const draw = (at, say, now) => ({ at, say, tree: { cells, tone: { good: done, kept: open.filter((i) => i !== now && !done.includes(i)), now: [now].filter((i) => i !== undefined) } }, result: { cells: result, tone: { good: at === 'write' ? [result.length - 1] : [] } } })
        function* walk(i) {
          const [l, r] = kids[i]
          open.push(i)
          if (l !== null) { yield draw('left', `${cells[i]} has to wait. First comes everything on its left, from ${cells[l]} on.`, i); yield* walk(l) }
          result.push(cells[i]); done.push(i)
          yield draw('write', `${l === null ? `Nothing hangs on the left of ${cells[i]}` : `The left part of ${cells[i]} is through`}. Write down ${cells[i]}.`, i)
          if (r !== null) { yield draw('right', `Now the right part of ${cells[i]}, from ${cells[r]} on.`, r); yield* walk(r) }
          open.pop()
        }
        if (cells.length) yield* walk(0)
        yield draw('end', cells.length ? `Both sides of the root are through. The order is ${result.length > 14 ? 'complete' : result.join(', ')}.` : 'The tree is empty, and so is the list.')
        return result
      },
      code: {
        python: `
def values_in_order(root):
    result = []

    def walk(node):
        if not node:
            return
        walk(node.left)            #@ left
        result.append(node.value)  #@ write
        walk(node.right)           #@ right

    walk(root)
    return result                  #@ end
`,
        js: `
function valuesInOrder(root) {
  const result = [];

  function walk(node) {
    if (!node) return;
    walk(node.left);          //@ left
    result.push(node.value);  //@ write
    walk(node.right);         //@ right
  }

  walk(root);
  return result;              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] valuesInOrder(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    walk(root, result);
    return result.stream().mapToInt(x -> x).toArray();  //@ end
  }

  static void walk(TreeNode node, List<Integer> result) {
    if (node == null) return;
    walk(node.left, result);                            //@ left
    result.add(node.value);                             //@ write
    walk(node.right, result);                           //@ right
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(TreeNode* node, vector<int>& result) {
  if (!node) return;
  walk(node->left, result);       //@ left
  result.push_back(node->value);  //@ write
  walk(node->right, result);      //@ right
}

vector<int> valuesInOrder(TreeNode* root) {
  vector<int> result;
  walk(root, result);
  return result;                  //@ end
}
`,
      },
    },
    {
      id: 'stack',
      name: 'A stack of nodes that have to wait',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every node is put onto the stack once and taken off once. The stack never holds more than one branch.',
      idea: [
        'Go to the left as far as you can, and put every node you pass onto a stack: it is not due yet.',
        'When it goes no further, take the top node off and write it down. Then step to its right child and begin again: from there to the left as far as you can.',
      ],
      right: 'On the stack lie the nodes whose left part is being worked on, the nearest one on top. When you cannot go further to the left, the left part of the top node is complete, so it is its turn. Its right part comes before the node below it on the stack, since it belongs to the left part of that one.',
      use: 'When the tree can be deep, or when you want to stop in between and go on later, as for the k-th smallest value of a search tree.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'stack', label: 'waiting' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], waiting = []
        let node = cells.length ? 0 : null
        const draw = (at, say, now) => ({ at, say, tree: { cells, tone: { good: done, kept: [...waiting], now: [now].filter((i) => i !== null && i !== undefined) } }, waiting: { cells: waiting.map((i) => cells[i]) }, result: { cells: result, tone: { good: at === 'write' ? [result.length - 1] : [] } } })
        while (node !== null || waiting.length) {
          while (node !== null) {
            const [l] = kids[node]
            waiting.push(node)
            yield draw('down', `${cells[node]} goes onto the stack. ${l === null ? 'It has no left child, so go no further.' : `On its left is ${cells[l]}, go there.`}`, node)
            node = l
          }
          node = waiting.pop()
          result.push(cells[node]); done.push(node)
          const it = cells[node]
          yield draw('write', kids[node][0] !== null ? `Everything on the left of ${it} is written down, so ${it} is due. Take it off the stack and write it down.`
            : result.length === 1 ? `A node is due when everything on its left is written down. On the left of ${it} there is nothing, so take it off the stack and write it down.`
              : `On the left of ${it} there is nothing, so it is due at once. Take it off the stack and write it down.`, node)
          const old = node
          node = kids[node][1]
          if (node !== null) yield draw('right', `On the right of ${cells[old]} is ${cells[node]}. From there it goes to the left again.`, node)
          else if (waiting.length) yield draw('right', `${cells[old]} has no right child. That completes the left part of ${cells[waiting.at(-1)]}, which is on top of the stack.`)
        }
        yield draw('end', cells.length ? 'No node to go to and none on the stack: all values are written down.' : 'The tree is empty, so nothing is done.')
        return result
      },
      code: {
        python: `
def values_in_order(root):
    result = []
    waiting = []
    node = root
    while node or waiting:
        while node:
            waiting.append(node)   #@ down
            node = node.left       #@ down
        node = waiting.pop()       #@ write
        result.append(node.value)  #@ write
        node = node.right          #@ right
    return result                  #@ end
`,
        js: `
function valuesInOrder(root) {
  const result = [], waiting = [];
  let node = root;
  while (node || waiting.length > 0) {
    while (node) {
      waiting.push(node);     //@ down
      node = node.left;       //@ down
    }
    node = waiting.pop();     //@ write
    result.push(node.value);  //@ write
    node = node.right;        //@ right
  }
  return result;              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] valuesInOrder(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    TreeNode node = root;
    while (node != null || !waiting.isEmpty()) {
      while (node != null) {
        waiting.push(node);                             //@ down
        node = node.left;                               //@ down
      }
      node = waiting.pop();                             //@ write
      result.add(node.value);                           //@ write
      node = node.right;                                //@ right
    }
    return result.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> valuesInOrder(TreeNode* root) {
  vector<int> result;
  vector<TreeNode*> waiting;
  TreeNode* node = root;
  while (node || !waiting.empty()) {
    while (node) {
      waiting.push_back(node);      //@ down
      node = node->left;            //@ down
    }
    node = waiting.back();          //@ write
    waiting.pop_back();             //@ write
    result.push_back(node->value);  //@ write
    node = node->right;             //@ right
  }
  return result;                    //@ end
}
`,
      },
    },
    {
      id: 'borrowed-arrows',
      name: 'Borrow empty arrows for the way back',
      time: 'O(n)', space: 'O(1)',
      cost: 'Looking for the last node of a left part uses each right arrow twice at most: once to lay the way back, once to remove it.',
      idea: [
        'The stack only serves to find the way back up. The last node of a left part, the one farthest to the right in it, has an empty right arrow. Let it point back to the node that waits.',
        'So at a node with a left part, look for that last node: one step to the left, then to the right as long as it goes, but never over an arrow that leads back here. If its arrow is empty, let it point to this node and go left. If it leads here already, you have come back over it: the left part is through. Take the arrow away again, write the node down and go right.',
      ],
      right: 'The last node of the left part is written down right before the waiting node, so an arrow between them leads exactly to the one that is due. Each borrowed arrow is found again when the walk returns to its target, and is removed there. So in the end the tree is as it was.',
      use: 'When there is no memory for a stack. Not while others read the same tree, because in between its arrows are different.',
      views: { tree: { type: 'tree', label: 'tree, below a node its borrowed arrow' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], lent = {}
        let node = cells.length ? 0 : null
        const draw = (at, say, tone = {}) => ({ at, say, tree: { cells, notes: Object.fromEntries(Object.entries(lent).map(([i, to]) => [i, `→ ${cells[to]}`])), at: { node }, tone: { good: done, ...tone } }, result: { cells: result, tone: { good: ['write', 'back'].includes(at) ? [result.length - 1] : [] } } })
        const write = (i) => { result.push(cells[i]); done.push(i) }
        while (node !== null) {
          const [l, r] = kids[node]
          if (l === null) {
            write(node)
            const home = lent[node]
            yield draw('write', `${cells[node]} has no left part. Write it down. ${home !== undefined ? `Its borrowed arrow leads back to ${cells[home]}.` : r !== null ? `Go on to the right, to ${cells[r]}.` : 'On the right is nothing, the walk is over.'}`, { now: [node] })
            node = home ?? r
            continue
          }
          let before = l
          while (kids[before][1] !== null) before = kids[before][1]
          if (lent[before] === undefined) {
            yield draw('seek', `Everything on the left of ${cells[node]} comes first. The last one of that part is ${cells[before]}.`, { now: [node], pair: [before] })
            lent[before] = node
            yield draw('lend', `${cells[before]} has an empty right arrow. Let it lead back to ${cells[node]}, then go left to ${cells[l]}.`, { now: [node], pair: [before] })
            node = l
          } else {
            delete lent[before]
            write(node)
            const home = lent[node]
            yield draw('back', `The arrow of ${cells[before]} leads here, so the left part is through. Remove it and write down ${cells[node]}.${home !== undefined ? ` Go back to ${cells[home]}.` : r !== null ? ` Then go right, to ${cells[r]}.` : ''}`, { now: [node], pair: [before] })
            node = home ?? r
          }
        }
        yield draw('end', cells.length ? 'All values are written down, and every borrowed arrow is gone.' : 'The tree is empty, so there is nothing to walk.')
        return result
      },
      code: {
        python: `
def values_in_order(root):
    result = []
    node = root
    while node:
        if not node.left:
            result.append(node.value)                     #@ write
            node = node.right                             #@ write
            continue
        before = node.left                                #@ seek
        while before.right and before.right is not node:  #@ seek
            before = before.right                         #@ seek
        if not before.right:
            before.right = node                           #@ lend
            node = node.left                              #@ lend
        else:
            before.right = None                           #@ back
            result.append(node.value)                     #@ back
            node = node.right                             #@ back
    return result                                         #@ end
`,
        js: `
function valuesInOrder(root) {
  const result = [];
  let node = root;
  while (node) {
    if (!node.left) {
      result.push(node.value);                                            //@ write
      node = node.right;                                                  //@ write
      continue;
    }
    let before = node.left;                                               //@ seek
    while (before.right && before.right !== node) before = before.right;  //@ seek
    if (!before.right) {
      before.right = node;                                                //@ lend
      node = node.left;                                                   //@ lend
    } else {
      before.right = null;                                                //@ back
      result.push(node.value);                                            //@ back
      node = node.right;                                                  //@ back
    }
  }
  return result;                                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] valuesInOrder(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    TreeNode node = root;
    while (node != null) {
      if (node.left == null) {
        result.add(node.value);                                                    //@ write
        node = node.right;                                                         //@ write
        continue;
      }
      TreeNode before = node.left;                                                 //@ seek
      while (before.right != null && before.right != node) before = before.right;  //@ seek
      if (before.right == null) {
        before.right = node;                                                       //@ lend
        node = node.left;                                                          //@ lend
      } else {
        before.right = null;                                                       //@ back
        result.add(node.value);                                                    //@ back
        node = node.right;                                                         //@ back
      }
    }
    return result.stream().mapToInt(x -> x).toArray();                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> valuesInOrder(TreeNode* root) {
  vector<int> result;
  TreeNode* node = root;
  while (node) {
    if (!node->left) {
      result.push_back(node->value);                                        //@ write
      node = node->right;                                                   //@ write
      continue;
    }
    TreeNode* before = node->left;                                          //@ seek
    while (before->right && before->right != node) before = before->right;  //@ seek
    if (!before->right) {
      before->right = node;                                                 //@ lend
      node = node->left;                                                    //@ lend
    } else {
      before->right = nullptr;                                              //@ back
      result.push_back(node->value);                                        //@ back
      node = node->right;                                                   //@ back
    }
  }
  return result;                                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes a node down before its left part',
      js: `
function valuesInOrder(root) {
  const result = [];
  const walk = (node) => {
    if (!node) return;
    result.push(node.value);
    walk(node.left);
    walk(node.right);
  };
  walk(root);
  return result;
}
`,
    },
    {
      name: 'Sorts the values',
      js: `
function valuesInOrder(root) {
  const result = [], waiting = root ? [root] : [];
  for (const node of waiting) {
    result.push(node.value);
    for (const child of [node.left, node.right]) if (child) waiting.push(child);
  }
  return result.sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Leaves the borrowed arrows in the tree',
      js: `
function valuesInOrder(root) {
  const result = [];
  let node = root;
  while (node) {
    if (node.left) {
      let before = node.left;
      while (before.right && before.right !== node) before = before.right;
      if (!before.right) {
        before.right = node;
        node = node.left;
        continue;
      }
    }
    result.push(node.value);
    node = node.right;
  }
  return result;
}
`,
    },
    {
      name: 'Does not go left again below a right child',
      js: `
function valuesInOrder(root) {
  const result = [], waiting = [];
  for (let node = root; node; node = node.left) waiting.push(node);
  while (waiting.length) {
    const node = waiting.pop();
    result.push(node.value);
    if (node.right) waiting.push(node.right);
  }
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing down on the way down', text: 'A node is passed before its left part, but it is not due yet. Written down at once, the root comes first, and that is the order called preorder.', wrong: 'Writes a node down before its left part', shows: { root: [2, 1, 3] } },
    { title: 'Sorting', text: 'Only in a search tree the values come out in rising order. In any other tree the order depends on where the nodes hang, not on what they hold.', wrong: 'Sorts the values', shows: { root: [1, 2] } },
    { title: 'Forgetting the left part of a right child', text: 'When you step to a right child, it is a new start: go to the left from there as far as you can. Otherwise everything that hangs on that side is lost.', wrong: 'Does not go left again below a right child', shows: { root: [1, null, 3, 2] } },
    { title: 'Leaving borrowed arrows behind', text: 'An arrow that is not removed makes a circle in the tree. The next one who walks through it may never come to an end. The list you return is right all the same, so this is easy to overlook.', wrong: 'Leaves the borrowed arrows in the tree', shows: { root: [2, 1, 3] } },
  ],
  questions: [
    { q: 'What is this order good for?', a: 'In a search tree it gives the values sorted, from the smallest to the largest. So it is used to check a search tree, to find the k-th smallest value and to go from one value to the next.' },
    { q: 'Which other orders are there?', a: 'Preorder writes a node before both of its parts, postorder after them. Preorder suits copying a tree, postorder anything that needs the answers of both sides first, such as heights.' },
    { q: 'Can the tree be rebuilt from this list?', a: 'Not from this one alone: many trees give the same list. Together with the preorder or the postorder it works if all values are different.' },
    { q: 'Why is the walk with borrowed arrows not slower?', a: 'It looks for the last node of a left part twice, but the right arrows it follows there belong to no other search. All searches together take about 2n steps.' },
  ],
  related: ['level-order-of-a-tree'],
}
