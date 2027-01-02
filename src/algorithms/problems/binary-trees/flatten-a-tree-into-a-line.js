// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// The places in the order of the line: a hiker, everybody on the left, everybody on the right.
const lineOf = (cells) => { const kids = kidsOf(cells), out = []; const walk = (i) => { if (i === null) return; out.push(i); walk(kids[i][0]); walk(kids[i][1]) }; if (cells.length) walk(0); return out }
const written = (order, cells) => order.flatMap((i, at) => (at ? [null, cells[i]] : [cells[i]]))
const leftHands = (n) => [1, ...Array.from({ length: n - 1 }, (_, i) => (i ? [null, i + 2] : [2])).flat()]
const hikers = (n) => `${n} ${n === 1 ? 'hiker' : 'hikers'}`

export default {
  rank: 478,
  title: 'Flatten a tree into a line',
  also: ['flatten binary tree to linked list', 'tree to a list of right children', 'preorder list in place'],
  level: 'medium',
  sections: ['linked-lists'],
  tags: ['tree', 'linked list', 'recursion', 'depth-first search'],
  topics: ['trees', 'linked-lists', 'stacks'],
  about: 'A group of hikers holds hands like a tree. The path gets narrow: put them all in single file.',

  task: [
    'A group goes for a walk. The guide in front leads at most two others, one by the left hand and one by the right hand. Each of these leads at most two more, and so on: a binary tree. The value of a node is the number on the back of the hiker.',
    'Now the path gets narrow, and all have to walk in single file. Behind each hiker first comes everybody on the left hand, then everybody on the right hand. At the end nobody holds anyone by the left hand any more, and by the right hand everybody leads the next one of the line.',
    'Change the tree that way and return its `root`. Use the nodes that are there, do not make new ones. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'singleFile',
    takes: { root: { type: 'tree', label: 'Hikers, level by level', min: 1, max: 1000, upTo: 30000, most: 8 } },
    gives: 'tree',
  },
  examples: [
    { in: { root: [50, 20, 80, 70, 30, null, 90] }, out: [50, null, 20, null, 70, null, 30, null, 80, null, 90], why: 'Behind 50 comes the left part 20, 70, 30, then the right part 80, 90. Each one hangs on the right of the one before.' },
    { in: { root: [10, 20, null, 30] }, out: [10, null, 20, null, 30], why: 'They walked one behind the other already, but by the left hand.' },
    { in: { root: [] }, out: [], why: 'Without hikers there is nothing to do.' },
  ],
  limits: [
    { is: '0 to 30,000 hikers', so: 'Whoever goes to the end of the line again for each hiker needs hundreds of millions of steps.' },
    { is: 'At most 500 levels in the beginning', so: 'Recursion over the given tree is fine. In the finished line there are as many levels as hikers, so do not recurse over that.', met: ({ root }) => levels(root) === 500 },
    { is: 'Numbers from 1 to 1,000', so: 'Two hikers can have the same number. Work with the nodes and not with the numbers.' },
  ],
  hints: [
    'In which order do the hikers stand at the end? You know this order: first the node, then its left part, then its right part.',
    'As soon as you hang something new on the right of a node, the old right part is lost unless somebody holds it. Who could hold it?',
    'Look at one hiker with both hands full. Behind which hiker of the left part must the whole right part go?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the group, below: place in the line' }, line: { type: 'list', label: 'in single file' } },
    *steps({ root: cells }) {
      const order = lineOf(cells), draw = (say, tone, n = 0) => ({ say, tree: { cells, tone, notes: Object.fromEntries(order.slice(0, n).map((i, at) => [i, at + 1])) }, line: { cells: order.slice(0, n).map((i) => cells[i]) } })
      yield draw('50 is in front, with 20 by the left hand and 80 by the right hand. The path gets narrow: who walks behind whom?', { now: [0] })
      yield draw('The guide stays in front. Then comes everybody on the left hand: first 20.', { good: [0], now: [1] }, 2)
      yield draw('For 20 the same rule holds: first the left hand with 70, then the right hand with 30.', { good: [0, 1], now: [3, 4] }, 4)
      yield draw('Only when the whole left part is in line does the right part follow: 80, and behind it 90.', { good: [0, 1, 3, 4], now: [2, 6] }, 6)
      yield draw('Each arrow is a right hand now, and all left hands are free. As a tree this is one long branch to the right.', { good: order }, 6)
    },
  },
  hidden: [
    { name: 'One hiker', in: { root: [7] }, breaks: 'Code that goes on to a child without looking whether there is one.' },
    { name: 'In single file already', in: { root: [4, null, 3, null, 2, null, 1] }, breaks: 'Code that loses what hangs on the right when there is nothing on the left.' },
    { name: 'One on each hand', in: { root: [1, 2, 3] }, breaks: 'Code that lets go of the right part.', catches: ['Lets go of the right part'] },
    { name: 'All hands full', in: { root: [40, 20, 60, 10, 30, 50, 70] }, breaks: 'Code that hangs the right part on the first of the left part.', catches: ['Lets go of the right part', 'Hangs the right part on the first of the left part', 'Lines them up row by row'] },
    { name: 'The left part ends far on the right', in: { root: [1, 2, 7, null, 3, null, null, null, 4] }, breaks: 'Code that lines them up row by row.', catches: ['Lets go of the right part', 'Hangs the right part on the first of the left part', 'Lines them up row by row'] },
    { name: 'The left part ends on a left hand', in: { root: [1, 2, 9, null, 3, null, null, 4] }, breaks: 'Code that hangs the right part on the first of the left part, or that lines them up row by row.', catches: ['Lets go of the right part', 'Hangs the right part on the first of the left part', 'Lines them up row by row'] },
    { name: 'A zigzag', in: { root: [5, 3, null, null, 4, 1, null, null, 2] }, breaks: 'Code that only turns the left side of the first hiker. Here the way changes sides on every level.' },
    { name: 'Equal numbers', in: { root: [6, 6, 8, 6, null, null, 6] }, breaks: 'Code that lets go of the right part, or that lines them up row by row.', catches: ['Lets go of the right part', 'Lines them up row by row'] },
    { name: 'Smallest and largest number', in: { root: [1000, 1, 1000] }, breaks: 'Code that lets go of the right part.', catches: ['Lets go of the right part'] },
    { name: '500 levels, all by the left hand', in: { root: leftHands(500) }, breaks: 'Code that only turns the top of the tree. Here every single level hangs on the left and has to be moved.' },
    { name: 'Random, size 30,000', size: 30000, make: 'random', breaks: 'Code that hangs the right part on the first of the left part, or that lines them up row by row.', catches: ['Lets go of the right part', 'Hangs the right part on the first of the left part', 'Lines them up row by row'] },
    { name: 'Hardest, size 30,000', size: 30000, make: 'worst', breaks: 'Code that hangs the right part on the first of the left part, or that lets go of the right part.', catches: ['Lets go of the right part', 'Hangs the right part on the first of the left part', 'Lines them up row by row'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ root: r.tree(n, 1, 99) }),
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => i % 1000 + 1) }),

  approaches: [
    {
      id: 'list-then-link',
      name: 'Write the order down, then link',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each hiker is written down once and linked once. The list holds all n of them.',
      idea: [
        'Go through the tree in the order in which they are to stand: the hiker, then the left part, then the right part. Put each node into a list, and change no hand yet.',
        'Then go along the list. Everybody lets go with the left hand and takes the next one of the list by the right hand.',
      ],
      right: 'The order is that of the task, since at every hiker the left part is written down as a whole before the right one begins. While the tree is read, nothing is changed, so nobody can get lost. Afterwards the tree is no longer needed, because the list knows all.',
      use: 'The safe way if memory does not matter. Reading and changing are two separate steps.',
      views: { tree: { type: 'tree', label: 'the group at the beginning' }, line: { type: 'list', label: 'list of the nodes, arrows are right hands' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), order = [], next = []
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, tree: { cells, tone: { kept: order, ...tone } }, line: { cells: order.map((i) => cells[i]), next: order.map((_, i) => next[i] ?? null), tone: mark } })
        function* walk(i) {
          if (i === null) return
          order.push(i)
          const [l, r] = kids[i], v = cells[i]
          yield draw('note', `Write down ${v}. ${l !== null ? `Go on with the left part, ${cells[l]}${r !== null ? `. The right part, ${cells[r]}, has to wait` : ''}` : r !== null ? `The left hand is free, so go on with ${cells[r]}` : 'Both hands are free, so go back'}.`, { now: [i] }, { now: [order.length - 1] })
          yield* walk(l)
          yield* walk(r)
        }
        if (cells.length) yield* walk(0)
        for (let i = 0; i + 1 < order.length; i++) {
          next[i] = i + 1
          yield draw('link', `${cells[order[i]]} ${kids[order[i]][0] === null ? 'has the left hand free already and takes' : 'lets go with the left hand and takes'} ${cells[order[i + 1]]} by the right hand.`, { now: [order[i], order[i + 1]] }, { now: [i, i + 1] })
        }
        yield draw('end', order.length ? `${cells[order.at(-1)]} is the last one and leads nobody. ${hikers(order.length)} in single file, with ${cells[0]} in front.` : 'There are no hikers, so there is no line.', { good: order }, { good: order.map((_, i) => i) })
        return written(order, cells)
      },
      code: {
        python: `
def single_file(root):
    order = []

    def walk(node):
        if node:
            order.append(node)                     #@ note
            walk(node.left)
            walk(node.right)

    walk(root)
    for i, node in enumerate(order):
        node.left = None                           #@ link
        node.right = order[i + 1] if i + 1 < len(order) else None    #@ link
    return root                                    #@ end
`,
        js: `
function singleFile(root) {
  const order = [];
  function walk(node) {
    if (!node) return;
    order.push(node);                              //@ note
    walk(node.left);
    walk(node.right);
  }
  walk(root);
  order.forEach((node, i) => {
    node.left = null;                              //@ link
    node.right = order[i + 1] ?? null;             //@ link
  });
  return root;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode singleFile(TreeNode root) {
    List<TreeNode> order = new ArrayList<>();
    walk(root, order);
    for (int i = 0; i < order.size(); i++) {
      TreeNode node = order.get(i);
      node.left = null;                                                   //@ link
      node.right = i + 1 < order.size() ? order.get(i + 1) : null;        //@ link
    }
    return root;                                                          //@ end
  }

  static void walk(TreeNode node, List<TreeNode> order) {
    if (node == null) return;
    order.add(node);                                                      //@ note
    walk(node.left, order);
    walk(node.right, order);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(TreeNode* node, vector<TreeNode*>& order) {
  if (!node) return;
  order.push_back(node);                                                  //@ note
  walk(node->left, order);
  walk(node->right, order);
}

TreeNode* singleFile(TreeNode* root) {
  vector<TreeNode*> order;
  walk(root, order);
  for (size_t i = 0; i < order.size(); i++) {
    order[i]->left = nullptr;                                             //@ link
    order[i]->right = i + 1 < order.size() ? order[i + 1] : nullptr;      //@ link
  }
  return root;                                                            //@ end
}
`,
      },
    },
    {
      id: 'from-the-back',
      name: 'Build the line from its end',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each hiker is treated once. The line needs no memory of its own, only the open calls, one for each of the h levels.',
      idea: [
        'Whoever stands last has nobody to lead. So begin at the end of the line: everything is done in reverse, first the right part, then the left part, and the hiker in front of them last.',
        'Remember who was treated just before, that is `next`. This is the front of the line so far. The new one takes it by the right hand, lets go with the left hand and is the front from now on.',
      ],
      right: 'The reverse of “self, left, right” is “right, left, self”. So each hiker is treated right after the one who comes next in the line, and `next` is that one. When the hands are changed, both parts are in the line already, so nothing is lost by it.',
      use: 'Short and without a list. A good choice if you like recursion and the tree is not too deep.',
      views: { tree: { type: 'tree', label: 'the group, below: place from the end' }, line: { type: 'list', label: 'the line so far, from its front' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), line = [], notes = {}
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, tree: { cells, tone: { good: line, ...tone }, notes: { ...notes } }, line: { cells: line.map((i) => cells[i]), tone: mark } })
        yield draw('begin', cells.length ? 'Who is the last of the line? Always go to the right part first. If there is none, to the left part.' : 'There are no hikers, so the line stays empty.', cells.length ? { now: [0] } : {})
        function* walk(i) {
          if (i === null) return
          const [l, r] = kids[i], v = cells[i]
          yield* walk(r)
          yield* walk(l)
          const front = line[0]
          line.unshift(i)
          notes[i] = line.length
          const parts = l === null && r === null ? `Nothing hangs on ${v}` : `${[r, l].filter((x) => x !== null).map((x) => cells[x]).join(' and ')} ${l !== null && r !== null ? 'are' : 'is'} in line, so it is the turn of ${v}`
          yield draw(['below', 'tie'], front === undefined ? `${parts}, and nobody comes behind. ${v} is the end of the line.` : line.length === 2 ? `${parts}. The left hand is freed, the right hand takes the front of the line, ${cells[front]}.` : `${parts}. The right hand takes ${cells[front]}.`, { now: [i], pair: front === undefined ? [] : [front] }, { now: [0], pair: front === undefined ? [] : [1] })
        }
        if (cells.length) yield* walk(0)
        yield draw('end', cells.length ? `The guide ${cells[0]} came last and is in front. ${hikers(line.length)} are in single file.` : 'Return the empty tree.', {}, { good: line.map((_, i) => i) })
        return written(line, cells)
      },
      code: {
        python: `
def single_file(root):
    following = None                #@ begin

    def walk(node):
        nonlocal following
        if not node:
            return
        walk(node.right)            #@ below
        walk(node.left)             #@ below
        node.right = following      #@ tie
        node.left = None            #@ tie
        following = node            #@ tie

    walk(root)
    return root                     #@ end
`,
        js: `
function singleFile(root) {
  let next = null;                  //@ begin
  function walk(node) {
    if (!node) return;
    walk(node.right);               //@ below
    walk(node.left);                //@ below
    node.right = next;              //@ tie
    node.left = null;               //@ tie
    next = node;                    //@ tie
  }
  walk(root);
  return root;                      //@ end
}
`,
        java: `
class Solution {
  static TreeNode next;

  static TreeNode singleFile(TreeNode root) {
    next = null;                    //@ begin
    walk(root);
    return root;                    //@ end
  }

  static void walk(TreeNode node) {
    if (node == null) return;
    walk(node.right);               //@ below
    walk(node.left);                //@ below
    node.right = next;              //@ tie
    node.left = null;               //@ tie
    next = node;                    //@ tie
  }
}
`,
        cpp: `
void walk(TreeNode* node, TreeNode*& next) {
  if (!node) return;
  walk(node->right, next);          //@ below
  walk(node->left, next);           //@ below
  node->right = next;               //@ tie
  node->left = nullptr;             //@ tie
  next = node;                      //@ tie
}

TreeNode* singleFile(TreeNode* root) {
  TreeNode* next = nullptr;         //@ begin
  walk(root, next);
  return root;                      //@ end
}
`,
      },
    },
    {
      id: 'hang-behind',
      name: 'Hang the right part behind the left part',
      time: 'O(n)', space: 'O(1)',
      cost: 'You go along every right hand twice at most: once in the search for the last of a left part, once on the way down the line. Nothing is stored but two nodes.',
      idea: [
        'Take a hiker with somebody on the left hand. The right part has to go behind the whole left part, that is behind its last one. You find the last one if you go from the left child always to the right.',
        'Give the right part to the right hand of this last one. Now the right hand of the hiker is free, and the left part can move over there. Then go on to the next one in the line and do the same.',
      ],
      right: 'In the order “self, left, right” the last of a left part is the one you reach by going always to the right, unless something still hangs on the left hand there. But then this hiker gets a turn later: the right part, with all that was hung there, moves behind the left part. So the order is kept at every move, and nobody is ever let go without being held by another.',
      use: 'When memory has to stay small, or when the tree may be so deep that a recursion fails. It needs neither a list nor a stack.',
      views: { tree: { type: 'tree', label: 'the group as it holds hands now' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = []
        const draw = (at, say, tone = {}, at2) => ({ at, say, tree: { cells, kids: kids.map((k) => [...k]), root: cells.length ? 0 : null, tone: { good: done, ...tone }, at: at2 === undefined || at2 === null ? {} : { node: at2 } } })
        let node = cells.length ? 0 : null
        yield draw('begin', cells.length ? 'Go down the line from the guide. Whoever holds somebody by the left hand gets sorted.' : 'There are no hikers, so there is nothing to sort.', {}, node)
        while (node !== null) {
          const [l, r] = kids[node], v = cells[node]
          if (l === null) {
            done.push(node)
            yield draw('next', `The left hand of ${v} is free. ${r === null ? 'And nobody comes behind, so this is the end of the line.' : `Nothing has to change, go on to ${cells[r]}.`}`, { now: [node] }, node)
          } else {
            const way = [l]
            while (kids[way.at(-1)][1] !== null) way.push(kids[way.at(-1)][1])
            const last = way.at(-1)
            yield draw('last', `${v} leads ${cells[l]} by the left hand. ${way.length > 1 ? `From there always right: ${way.slice(1).map((i) => cells[i]).join(', ')}. So ${cells[last]} is the last one.` : `Nobody is on the right hand of ${cells[l]}, so ${cells[l]} is the last one there.`}`, { now: [node], pair: way.slice(0, -1), kept: [last] }, node)
            kids[last][1] = r
            kids[node] = [null, l]
            done.push(node)
            yield draw('move', `${r === null ? `The right hand of ${v} is free anyway.` : `${cells[last]} takes over ${cells[r]} with all behind it. Now the right hand of ${v} is free.`} ${cells[l]} moves over to it, and the left hand is empty.`, { now: [l], ...(r === null ? {} : { pair: [r], kept: [last] }) }, node)
          }
          node = kids[node][1]
        }
        const order = lineOf(cells)
        yield draw('end', cells.length ? `All left hands are free: ${hikers(order.length)} in single file. Return the guide ${cells[0]}.` : 'Return the empty tree.')
        return written(order, cells)
      },
      code: {
        python: `
def single_file(root):
    node = root                         #@ begin
    while node:
        if node.left:
            last = node.left
            while last.right:           #@ last
                last = last.right       #@ last
            last.right = node.right     #@ move
            node.right = node.left      #@ move
            node.left = None            #@ move
        node = node.right               #@ next
    return root                         #@ end
`,
        js: `
function singleFile(root) {
  let node = root;                      //@ begin
  while (node) {
    if (node.left) {
      let last = node.left;
      while (last.right) { last = last.right; }  //@ last
      last.right = node.right;          //@ move
      node.right = node.left;           //@ move
      node.left = null;                 //@ move
    }
    node = node.right;                  //@ next
  }
  return root;                          //@ end
}
`,
        java: `
class Solution {
  static TreeNode singleFile(TreeNode root) {
    TreeNode node = root;               //@ begin
    while (node != null) {
      if (node.left != null) {
        TreeNode last = node.left;
        while (last.right != null) last = last.right;  //@ last
        last.right = node.right;        //@ move
        node.right = node.left;         //@ move
        node.left = null;               //@ move
      }
      node = node.right;                //@ next
    }
    return root;                        //@ end
  }
}
`,
        cpp: `
TreeNode* singleFile(TreeNode* root) {
  TreeNode* node = root;                //@ begin
  while (node) {
    if (node->left) {
      TreeNode* last = node->left;
      while (last->right) last = last->right;  //@ last
      last->right = node->right;        //@ move
      node->right = node->left;         //@ move
      node->left = nullptr;             //@ move
    }
    node = node->right;                 //@ next
  }
  return root;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets go of the right part',
      js: `
function singleFile(root) {
  for (let node = root; node; node = node.right) {
    if (node.left) {
      node.right = node.left;
      node.left = null;
    }
  }
  return root;
}
`,
    },
    {
      name: 'Hangs the right part on the first of the left part',
      js: `
function singleFile(root) {
  for (let node = root; node; node = node.right) {
    if (node.left) {
      if (node.right) node.left.right = node.right;
      node.right = node.left;
      node.left = null;
    }
  }
  return root;
}
`,
    },
    {
      name: 'Lines them up row by row',
      js: `
function singleFile(root) {
  const order = root ? [root] : [];
  for (const node of order) { order.push(...[node.left, node.right].filter((x) => x)); }
  order.forEach((node, i) => {
    node.left = null;
    node.right = order[i + 1] ?? null;
  });
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting go of the right part', text: 'After `node.right = node.left` nobody holds the old right part any more, and it cannot be found again. First give it to somebody else, then change the hand.', wrong: 'Lets go of the right part', shows: { root: [1, 2, 3] } },
    { title: 'Hanging it on the first instead of the last', text: 'The right part belongs behind the whole left part. If the left child takes it by the right hand, it lets go of whoever was there before.', wrong: 'Hangs the right part on the first of the left part', shows: { root: [1, 2, 4, null, 3] } },
    { title: 'Lining up row by row', text: 'A queue gives the order of the levels: the guide, then the two behind, and so on. Asked for is the whole left part before the first of the right part.', wrong: 'Lines them up row by row', shows: { root: [1, 2, 4, 3] } },
    { title: 'Forgetting to free the left hand', text: 'If `left` keeps its old target, a hiker is held by two hands. The tree is no tree any more, and whoever walks through it meets the same nodes again and again.' },
  ],
  questions: [
    { q: 'Is the last way not slow, with its search in every step?', a: 'No. A search goes along right hands inside a left part, and afterwards this part hangs on the right. So none of these hands is searched again, and all searches together take at most n steps.' },
    { q: 'Why do they have to hang on the right and not on the left?', a: 'It is only an agreement. The result is a linked list whose arrow is called `right`. For the left side link `left` to the next one and set `right` to nothing. The order in which you walk stays the same.' },
    { q: 'What is it good for?', a: 'After that a program can go through all nodes with a plain loop, without a stack and without recursion. The price is that the old shape is gone.' },
    { q: 'Can I get the tree back from the line?', a: 'Not from the line alone. Many trees give the same line. You would need a second order, such as the one with left part, node, right part, and different numbers.' },
  ],
  related: ['preorder-walk-of-a-tree', 'rebuild-a-tree-from-two-walks', 'fold-a-linked-list'],
}
