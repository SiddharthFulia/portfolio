// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// A single branch with n nodes. `side` 0 goes to the left, 1 to the right.
const branch = (n, side = 0) => { const out = [0]; for (let i = 1; i < n; i++) out.push(...(side ? [null, i % 1000] : [i % 1000, null])); if (n > 1 && !side) out.pop(); return out }

export default {
  rank: 271,
  title: 'Walk a tree from the leaves up',
  known: ['postorder traversal', 'iterative tree traversal'],
  also: ['binary tree postorder traversal', 'iterative postorder', 'left right root'],
  level: 'medium',
  sections: ['stacks-and-queues'],
  tags: ['tree', 'stack', 'recursion', 'depth-first search'],
  topics: ['trees', 'stacks', 'graph-traversal'],
  about: 'List a binary tree so that every node comes after everything below it, even if the tree is one long branch.',

  task: [
    'On a disk each folder holds at most two other folders, a left one and a right one. A folder can only be deleted when it is empty. So everything inside has to go first: all of the left part, then all of the right part, and the folder itself last.',
    'You get the outermost folder as `root`, each one marked with a number. Two folders may have the same number. Return the numbers in the order in which the folders are deleted. This is only a plan, so the tree itself has to stay as it is. The tests look at that too.',
    'The folders can lie inside each other 50,000 deep. A recursion, a function that calls itself, does not get down there. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'leavesFirst',
    takes: { root: { type: 'tree', label: 'Folders, level by level', min: -1000, max: 1000, least: 0, upTo: 50000, most: 11, stays: true } },
    gives: 'int[]',
  },
  examples: [
    { in: { root: [8, 3, 6, null, 1, 4, 9] }, out: [1, 3, 4, 9, 6, 8], why: 'Folder 1 is inside 3, so it goes first. Then 3 is empty. 4 and 9 have to go before 6, and 8 holds all the others.' },
    { in: { root: [2, 5, 5, 1] }, out: [1, 5, 5, 2], why: 'Two folders have the number 5. The one with the 1 inside is on the left and comes first, then the other one, then 2.' },
    { in: { root: [] }, out: [], why: 'There is no folder, so nothing has to be deleted.' },
  ],
  limits: [
    { is: '0 to 50,000 folders', so: 'Each is written down once. A few looks at every node are fine.' },
    { is: 'Up to 50,000 levels', so: 'With a function that calls itself, Python stops at 1,000 open calls, and JavaScript in a browser at about 10,000. So you need a stack of your own.', met: ({ root }) => root.length >= 99998 },
  ],
  hints: [
    'When you come back from the left child, the node is not due yet. When you come back from the right child, it is. How can you tell the two apart?',
    'Node, right part, left part is an order that a stack gives almost by itself. What does the result look like from the back?',
    'It is enough to remember the node that was written down last. What does it tell you when it is the right child of the top one on the stack?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'folders' }, answer: { type: 'row', label: 'answer', index: false } },
    *steps({ root: cells }) {
      const all = [1, 3, 4, 9, 6, 8], draw = (say, tone, n) => ({ say, tree: { cells, tone }, answer: { cells: all.slice(0, n), tone: { good: Array.from({ length: n }, (_, i) => i) } } })
      yield draw('Folder 8 holds the folders 3 and 6, and these hold others again.', { now: [0] }, 0)
      yield draw('8 cannot go first, and 3 cannot either: folder 1 is still inside.', { bad: [0, 1], pair: [4] }, 0)
      yield draw('So the order begins with 1. After that 3 is empty and can go.', { good: [4, 1] }, 2)
      yield draw('Now the right side: 4 and 9 first, then the 6 around them.', { kept: [4, 1], good: [5, 6, 2] }, 5)
      yield draw('All the leaves first, 1, 4, 9, and then the rest would also empty every folder. But asked for is the left part complete, then the right one.', { bad: [4, 5, 6] }, 5)
      yield draw('The outermost folder 8 comes last. Return the six numbers in this order.', { good: [0, 1, 2, 4, 5, 6] }, 6)
    },
  },
  hidden: [
    { name: 'One folder', in: { root: [7] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Only left ones', in: { root: [1, 2, null, 3, null, 4] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Only right ones', in: { root: [1, null, 2, null, 3, null, 4] }, breaks: 'Code that writes a node as soon as its left part is done.', catches: ['Writes a node as soon as its left part is done'] },
    { name: 'Left and right in turn', in: { root: [1, 2, null, null, 3, 4, null, null, 5] }, breaks: 'Code that writes a node as soon as its left part is done.', catches: ['Writes a node as soon as its left part is done'] },
    { name: 'Three full levels', in: { root: [1, 2, 3, 4, 5, 6, 7] }, breaks: 'Code that goes floor by floor and turns the list around.', catches: ['Writes a node as soon as its left part is done', 'Goes floor by floor and turns the list around', 'Turns the order node, left, right around'] },
    { name: 'Everywhere the same number', in: { root: [6, 6, 6, 6, 6, null, 6] }, breaks: 'Code that recognises the last node by its number.', catches: ['Recognises the last node by its number'] },
    { name: 'The same number on both sides', in: { root: [1, 4, 4, 2, 2, 3] }, breaks: 'Code that turns the order node, left, right around.', catches: ['Writes a node as soon as its left part is done', 'Goes floor by floor and turns the list around', 'Turns the order node, left, right around', 'Recognises the last node by its number'] },
    { name: 'Smallest and largest number', in: { root: [0, 1000, -1000] }, breaks: 'Code that turns the order node, left, right around.', catches: ['Writes a node as soon as its left part is done', 'Turns the order node, left, right around'] },
    { name: '600 levels to the right', in: { root: branch(600, 1) }, breaks: 'Code that writes a node as soon as its left part is done.', catches: ['Writes a node as soon as its left part is done'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that recognises the last node by its number, or that goes floor by floor and turns the list around.', catches: ['Writes a node as soon as its left part is done', 'Goes floor by floor and turns the list around', 'Turns the order node, left, right around', 'Recognises the last node by its number'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Follow the rule with a recursion” runs out of memory here in Python.', catches: ['recursion: python'], near: ['recursion: js'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, n > 11 ? 999 : r.pick([3, 30])) }),
  worst: (n) => ({ root: branch(n) }),

  approaches: [
    {
      id: 'recursion',
      name: 'Follow the rule with a recursion',
      time: 'O(n)', space: 'O(h)',
      cost: 'One call for each of the n nodes. The calls of a whole branch are open at the same time, that is h of them.',
      idea: [
        'The rule tells you what to do: first the left part, then the right part, then the node. Both parts are trees themselves, so the function calls itself for them.',
        'The computer keeps a stack for this behind the scenes. For every open call it notes how far the call has got. This stack has a limit, and a branch of 50,000 folders exceeds it.',
      ],
      right: 'The node is written down only after both calls have come back. By then all that hangs below it is in the list. An empty part writes nothing, so a leaf is written down at once.',
      use: 'Always when you know that the tree is not very deep. For a balanced tree with a million nodes 20 open calls are enough.',
      views: { tree: { type: 'tree', label: 'folders' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], open = []
        const draw = (at, say, now) => ({ at, say, vars: { 'open calls': open.length }, tree: { cells, tone: { good: done, pair: open.filter((i) => i !== now), now: now === undefined ? [] : [now] } }, result: { cells: result, tone: { good: at === 'write' ? [result.length - 1] : [] } } })
        function* walk(i) {
          const [l, r] = kids[i], leaf = l === null && r === null
          open.push(i)
          if (l !== null) { yield draw('left', i ? `${cells[i]} has to wait too. First the left part of it, from ${cells[l]} on.` : `Wanted is the first folder that is empty. ${cells[i]} is not: its left part has to go first, from ${cells[l]} on. So the call for ${cells[i]} waits.`, i); yield* walk(l) }
          if (r !== null) { yield draw('right', `${l === null ? `${cells[i]} has nothing on the left` : `The left part of ${cells[i]} is written`}. But the right part is still inside, from ${cells[r]} on.`, i); yield* walk(r) }
          open.pop()
          result.push(cells[i]); done.push(i)
          yield draw('write', leaf ? `${cells[i]} holds nothing, so it can be written down at once.` : `Everything inside ${cells[i]} is in the list. Now ${cells[i]} itself.`)
        }
        if (cells.length) yield* walk(0)
        yield draw('end', cells.length ? `The call for ${cells[0]} has come back, so the list is complete.` : 'There is no folder, so the list stays empty.')
        return result
      },
      code: {
        python: `
def leaves_first(root):
    result = []

    def walk(node):
        if not node:
            return
        walk(node.left)            #@ left
        walk(node.right)           #@ right
        result.append(node.value)  #@ write

    walk(root)
    return result                  #@ end
`,
        js: `
function leavesFirst(root) {
  const result = [];
  function walk(node) {
    if (!node) return;
    walk(node.left);          //@ left
    walk(node.right);         //@ right
    result.push(node.value);  //@ write
  }
  walk(root);
  return result;              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void walk(TreeNode node, List<Integer> result) {
    if (node == null) return;
    walk(node.left, result);   //@ left
    walk(node.right, result);  //@ right
    result.add(node.value);    //@ write
  }

  static List<Integer> leavesFirst(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    walk(root, result);
    return result;             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(TreeNode* node, vector<int>& result) {
  if (!node) return;
  walk(node->left, result);       //@ left
  walk(node->right, result);      //@ right
  result.push_back(node->value);  //@ write
}

vector<int> leavesFirst(TreeNode* root) {
  vector<int> result;
  walk(root, result);
  return result;                  //@ end
}
`,
      },
    },
    {
      id: 'turn-around',
      name: 'Write node, right, left and turn it around',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every node goes onto the stack and off again once, and turning the list around takes another n / 2 swaps. The stack holds one waiting node for each level at most.',
      idea: [
        'Read the wanted order from the back: the node, then its right part, then its left part. Now a node is due as soon as you meet it, and nobody has to wait. A stack can do that, a pile on which the last thing put on is the first to come off.',
        'Take the top node off, write it down and put its children on: first the left one, then the right one. So the right one is on top and comes next. At the end turn the whole list around.',
      ],
      right: 'Everything of the right part lies above the left child on the stack, so it is written down completely before the left child has its turn. This gives node, right part, left part at every node. Turned around it is left part, right part, node, for each part and for the whole tree.',
      use: 'The shortest way without recursion. It does not suit when something has to happen at each node, since the nodes are visited from the top down and only the list is right.',
      views: { tree: { type: 'tree', label: 'folders' }, stack: { type: 'stack', label: 'stack' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], stack = cells.length ? [0] : []
        const draw = (at, say, now, tone = {}) => ({ at, say, tree: { cells, tone: { good: done.filter((i) => i !== now), pair: [...stack], now: now === undefined ? [] : [now] } }, stack: { cells: stack.map((i) => cells[i]) }, result: { cells: result, tone } })
        yield draw('begin', cells.length ? `From the back the answer begins with ${cells[0]}, and ${cells[0]} you know at once. So collect it from the back. Put ${cells[0]} on the stack.` : 'There is no folder, so the stack is empty from the start.')
        while (stack.length) {
          const i = stack.pop(), [l, r] = kids[i]
          result.push(cells[i]); done.push(i)
          if (l !== null) stack.push(l)
          if (r !== null) stack.push(r)
          yield draw(l === null && r === null ? 'write' : ['write', 'push'], `Take off ${cells[i]} and write it down. ${l === null && r === null ? 'It holds nothing.' : l === null ? `Put on its right child ${cells[r]}.` : r === null ? `Put on its left child ${cells[l]}.` : `Put on its left child ${cells[l]}, then its right child ${cells[r]}.`}`, i, { now: [result.length - 1] })
        }
        result.reverse()
        if (cells.length) yield draw('end', `The stack is empty. Turn the list around: now ${cells[0]} is last, and what lies deepest on the left comes first.`, undefined, { good: result.map((_, k) => k) })
        else yield draw('end', 'Nothing was written, so there is nothing to turn around.')
        return result
      },
      code: {
        python: `
def leaves_first(root):
    stack = [root] if root else []    #@ begin
    result = []
    while stack:
        node = stack.pop()            #@ write
        result.append(node.value)     #@ write
        if node.left:                 #@ push
            stack.append(node.left)   #@ push
        if node.right:                #@ push
            stack.append(node.right)  #@ push
    result.reverse()                  #@ end
    return result                     #@ end
`,
        js: `
function leavesFirst(root) {
  const stack = root ? [root] : [], result = [];  //@ begin
  while (stack.length) {
    const node = stack.pop();                     //@ write
    result.push(node.value);                      //@ write
    if (node.left) stack.push(node.left);         //@ push
    if (node.right) stack.push(node.right);       //@ push
  }
  return result.reverse();                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> leavesFirst(TreeNode root) {
    Deque<TreeNode> stack = new ArrayDeque<>();
    List<Integer> result = new ArrayList<>();
    if (root != null) stack.push(root);                //@ begin
    while (!stack.isEmpty()) {
      TreeNode node = stack.pop();                     //@ write
      result.add(node.value);                          //@ write
      if (node.left != null) stack.push(node.left);    //@ push
      if (node.right != null) stack.push(node.right);  //@ push
    }
    Collections.reverse(result);                       //@ end
    return result;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> leavesFirst(TreeNode* root) {
  vector<TreeNode*> stack;
  vector<int> result;
  if (root) stack.push_back(root);                  //@ begin
  while (!stack.empty()) {
    TreeNode* node = stack.back();                  //@ write
    stack.pop_back();                               //@ write
    result.push_back(node->value);                  //@ write
    if (node->left) stack.push_back(node->left);    //@ push
    if (node->right) stack.push_back(node->right);  //@ push
  }
  reverse(result.begin(), result.end());            //@ end
  return result;                                    //@ end
}
`,
      },
    },
    {
      id: 'last-one',
      name: 'Remember which node was written last',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every node is put on once and taken off once, and looked at once more in between. The stack holds one branch, not the whole tree.',
      idea: [
        'Go to the left as far as possible and put every node you pass on the stack. When it goes no further, look at the top node, but leave it there: its right part may still be missing.',
        'If it has a right child that was not visited yet, go there and begin again. Otherwise write the node down and take it off.',
        'How do you know that the right child was visited? It is the last node of the right part. So if it is done, it is the one that was written down just before.',
      ],
      right: 'A node comes to the top when its left part is complete. It is written down in two cases only: it has no right child, or its right child was the last one written. In both cases nothing below it is missing. And since the right child is written after all its own nodes, no other node can stand between it and its parent in the list.',
      use: 'When the nodes really have to be visited in this order, as with deleting. Then it needs no list at all, only the stack with one branch.',
      views: { tree: { type: 'tree', label: 'folders' }, stack: { type: 'stack', label: 'stack' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), result = [], done = [], stack = []
        let node = cells.length ? 0 : null, last = null
        const draw = (at, say, now) => ({ at, say, vars: last === null ? {} : { last: cells[last] }, tree: { cells, tone: { good: done.filter((i) => i !== now), pair: stack.filter((i) => i !== now), now: now === undefined ? [] : [now] } }, stack: { cells: stack.map((i) => cells[i]) }, result: { cells: result, tone: { good: at === 'write' ? [result.length - 1] : [] } } })
        while (node !== null || stack.length) {
          if (node !== null) {
            const l = kids[node][0]
            stack.push(node)
            yield draw('down', node === 0 ? `Wanted is the first folder that is empty. ${cells[0]} may have something inside, so put it on the stack for later. ${l === null ? 'On its left is nothing.' : `On its left is ${cells[l]}, go there.`}` : `Put ${cells[node]} on the stack too. ${l === null ? 'On its left is nothing.' : `On its left is ${cells[l]}, so go on there.`}`, node)
            node = l
            continue
          }
          const top = stack.at(-1), r = kids[top][1]
          if (r !== null && r !== last) {
            yield draw('right', `On top is ${cells[top]}, and its left part is done. But ${cells[r]} is still inside on the right. So ${cells[top]} stays on the stack, and you go to ${cells[r]}.`, top)
            node = r
            continue
          }
          result.push(cells[top]); done.push(top)
          last = stack.pop()
          yield draw('write', r === null ? `On top is ${cells[top]}. ${kids[top][0] === null ? 'It holds nothing' : 'Its left part is done, and on the right is nothing'}, so write it down and take it off.` : `On top is ${cells[top]} again. Its right child ${cells[r]} was the last one written, so now it is the turn of ${cells[top]}.`, top)
        }
        yield draw('end', cells.length ? 'The stack is empty. Every folder comes after what it holds.' : 'There is no folder, so nothing is done.')
        return result
      },
      code: {
        python: `
def leaves_first(root):
    result, stack = [], []
    node, last = root, None
    while node or stack:
        if node:
            stack.append(node)                   #@ down
            node = node.left                     #@ down
            continue
        top = stack[-1]
        if top.right and top.right is not last:  #@ right
            node = top.right                     #@ right
        else:
            result.append(top.value)             #@ write
            last = stack.pop()                   #@ write
    return result                                #@ end
`,
        js: `
function leavesFirst(root) {
  const result = [], stack = [];
  let node = root, last = null;
  while (node || stack.length) {
    if (node) {
      stack.push(node);                     //@ down
      node = node.left;                     //@ down
      continue;
    }
    const top = stack[stack.length - 1];
    if (top.right && top.right !== last) {  //@ right
      node = top.right;                     //@ right
    } else {
      result.push(top.value);               //@ write
      last = stack.pop();                   //@ write
    }
  }
  return result;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> leavesFirst(TreeNode root) {
    List<Integer> result = new ArrayList<>();
    Deque<TreeNode> stack = new ArrayDeque<>();
    TreeNode node = root, last = null;
    while (node != null || !stack.isEmpty()) {
      if (node != null) {
        stack.push(node);                            //@ down
        node = node.left;                            //@ down
        continue;
      }
      TreeNode top = stack.peek();
      if (top.right != null && top.right != last) {  //@ right
        node = top.right;                            //@ right
      } else {
        result.add(top.value);                       //@ write
        last = stack.pop();                          //@ write
      }
    }
    return result;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> leavesFirst(TreeNode* root) {
  vector<int> result;
  vector<TreeNode*> stack;
  TreeNode *node = root, *last = nullptr;
  while (node || !stack.empty()) {
    if (node) {
      stack.push_back(node);                 //@ down
      node = node->left;                     //@ down
      continue;
    }
    TreeNode* top = stack.back();
    if (top->right && top->right != last) {  //@ right
      node = top->right;                     //@ right
    } else {
      result.push_back(top->value);          //@ write
      last = top;                            //@ write
      stack.pop_back();                      //@ write
    }
  }
  return result;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes a node as soon as its left part is done',
      js: `
function leavesFirst(root) {
  const result = [], stack = [];
  let node = root;
  while (node || stack.length) {
    while (node) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop();
    result.push(node.value);
    node = node.right;
  }
  return result;
}
`,
    },
    {
      name: 'Goes floor by floor and turns the list around',
      js: `
function leavesFirst(root) {
  const nodes = root ? [root] : [];
  for (const node of nodes) {
    if (node.right) nodes.push(node.right);
    if (node.left) nodes.push(node.left);
  }
  return nodes.map((node) => node.value).reverse();
}
`,
    },
    {
      name: 'Turns the order node, left, right around',
      js: `
function leavesFirst(root) {
  const stack = root ? [root] : [], result = [];
  while (stack.length) {
    const node = stack.pop();
    result.push(node.value);
    if (node.right) stack.push(node.right);
    if (node.left) stack.push(node.left);
  }
  return result.reverse();
}
`,
    },
    {
      name: 'Recognises the last node by its number',
      js: `
function leavesFirst(root) {
  const result = [], stack = [];
  let node = root;
  while (node || stack.length) {
    if (node) {
      stack.push(node);
      node = node.left;
      continue;
    }
    const top = stack[stack.length - 1];
    if (top.right && top.right.value !== result[result.length - 1]) node = top.right;
    else result.push(stack.pop().value);
  }
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the node off too early', text: 'After the left part a node is only half done. If it leaves the stack now and is written down, its right part comes behind it. That is the order from left to right, another task.', wrong: 'Writes a node as soon as its left part is done', shows: { root: [1, null, 2] } },
    { title: 'Forgetting that the right part was visited', text: 'If you only ask whether there is a right child, the answer is always yes. After coming back from there you go in again, and the walk never ends. Some note is needed, here it is `last`.' },
    { title: 'Comparing numbers instead of nodes', text: 'Two different nodes can have the same number. If the left child has the number of the right one, it looks as if the right part was finished. Compare the nodes themselves, not what is written on them.', wrong: 'Recognises the last node by its number', shows: { root: [1, 7, 7] } },
    { title: 'Turning around the wrong order', text: 'Node, left, right read from the back is right, left, node: the sides are exchanged. The right child has to be written before the left one, then turning around puts everything into place.', wrong: 'Turns the order node, left, right around', shows: { root: [1, 2, 3] } },
    { title: 'Putting the lowest floor first', text: 'From the lowest floor up every folder is empty when its turn comes, but the order is another one. On the left a whole part has to be finished before anything on the right is touched.', wrong: 'Goes floor by floor and turns the list around', shows: { root: [1, 2, 3, null, null, 4] } },
  ],
  questions: [
    { q: 'What is this order needed for?', a: 'For everything where a node depends on what is below it: freeing the memory of a tree, the size of a folder, the height of a part, the value of a formula such as (2 + 3) * 4 written as a tree.' },
    { q: 'Why is it harder than the other two orders without recursion?', a: 'Because each node is passed three times, and it is due only at the last time. In the other orders you can write it down when you meet it or when you take it off the stack.' },
    { q: 'Could a mark on the stack do the same as `last`?', a: 'Yes. Put each node on together with a yes or no that says whether its children have been put on already. The first time you turn the mark over and add the children, the second time you write the node down. This takes a little more memory.' },
    { q: 'Is it possible without any stack?', a: 'If each node knows its parent, yes: from the node you come from and the parent alone you can tell where to go next. Without this arrow the right arrows of the left parts can be bent for a while, but it gets fiddly.' },
  ],
  related: ['inorder-walk-of-a-tree', 'level-order-of-a-tree'],
}
