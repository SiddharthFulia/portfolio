const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// Both notes for a tree of this shape. `names` gives the values, one for each node, in the order root, left, right.
function notes(cells, names) {
  const kids = kidsOf(cells), preorder = [], inorder = [], open = cells.length ? [[0]] : []
  while (open.length) {
    const [i, value] = open.pop()
    if (value !== undefined) { inorder.push(value); continue }
    const name = names[preorder.length], [l, r] = kids[i]
    preorder.push(name)
    if (r !== null) open.push([r])
    open.push([i, name])
    if (l !== null) open.push([l])
  }
  return { preorder, inorder }
}
// The tree level by level from values and children, both counted along the first note.
function level(values, kids) {
  const out = [], waiting = values.length ? [0] : []
  for (const i of waiting) { out.push(i === null ? null : values[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.length && out.at(-1) === null) out.pop()
  return out
}
// Can the first note be read with a stack so that the second one comes out? Gives the number of levels, 0 if not.
function levelsOf(preorder, inorder) {
  const stack = []
  let j = 0, most = 0
  for (const x of preorder) {
    let last = null
    while (stack.length && stack.at(-1)[0] === inorder[j]) { last = stack.pop(); j++ }
    const deep = last ? last[1] + 1 : stack.length ? stack.at(-1)[1] + 1 : 1
    stack.push([x, deep])
    most = Math.max(most, deep)
  }
  while (stack.length && stack.at(-1)[0] === inorder[j]) { stack.pop(); j++ }
  return stack.length ? 0 : most
}
const leftLine = (n) => [0, ...from(1, n).flatMap((i) => (i + 1 < n ? [i, null] : [i]))]
// A line to the left with half of the nodes, at most 480, and at its end the rest in full levels.
const deep = (n) => { const long = n < 4 ? n : Math.min(480, n >> 1); return [...leftLine(long), ...(long < n ? [null] : []), ...from(long, n)] }

export default {
  rank: 268,
  title: 'Rebuild a tree from two walks',
  known: ['preorder and inorder'],
  also: ['construct binary tree from preorder and inorder traversal', 'build a tree from its traversals', 'reconstruct a binary tree'],
  level: 'medium',
  tags: ['tree', 'recursion', 'divide and conquer', 'hash map', 'stack'],
  topics: ['trees', 'divide-conquer', 'hash-tables'],
  about: 'The tree is gone, but two people wrote down its values in two different orders. Put the tree together again.',

  task: [
    'On a blackboard was a binary tree, and no value occurred twice. Before it was wiped off, two pupils copied the values, each in an order of their own.',
    'The first one wrote each node down before all that hangs below it: the node, then its left part, then its right part. This is `preorder`. The second one wrote first the left part, then the node, then the right part. This is `inorder`.',
    'Build the tree again and return its root, the node on top. Both notes come from the same tree, so there is exactly one answer. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'rebuildTree',
    takes: {
      preorder: { type: 'int[]', label: 'First note: node, left, right', min: -20000, max: 20000, least: 0, upTo: 20000, most: 8 },
      inorder: { type: 'int[]', label: 'Second note: left, node, right', min: -20000, max: 20000, least: 0, upTo: 20000, most: 8 },
    },
    gives: 'tree',
    valid({ preorder, inorder }) {
      if (preorder.length !== inorder.length) return 'Both notes need the same number of values.'
      const known = new Set(preorder)
      if (known.size < preorder.length) return 'No value may occur twice in a note.'
      if (inorder.some((x) => !known.has(x)) || new Set(inorder).size < inorder.length) return 'Both notes need the same values.'
      return preorder.length && !levelsOf(preorder, inorder) ? 'There is no tree that gives these two notes.' : undefined
    },
  },
  examples: [
    { in: { preorder: [6, 9, 4, 2, 8, 5], inorder: [9, 4, 6, 8, 2, 5] }, out: [6, 9, 2, null, 4, 8, 5], why: 'The first note begins with the root 6. In the second note 9 and 4 stand before the 6, so they are its left part. 8, 2 and 5 are the right part.' },
    { in: { preorder: [3, 5], inorder: [5, 3] }, out: [3, 5], why: 'In the second note the 5 comes before the 3, so it hangs on the left.' },
    { in: { preorder: [3, 5], inorder: [3, 5] }, out: [3, null, 5], why: 'The first note is the same as before. Only the second one tells that the 5 hangs on the right.' },
  ],
  limits: [
    { is: '0 to 20,000 values, none twice', so: 'So a value says exactly which node is meant. With equal values there could be several trees.' },
    { is: 'At most 500 levels', so: 'Searching the second note for every root can take 500 times 20,000 steps. A recursion (a function that calls itself) is no problem at this depth.', met: ({ preorder, inorder }) => levelsOf(preorder, inorder) === 500 },
    { is: 'Values between -20,000 and 20,000', so: 'They are names here. Which one is larger says nothing about the tree.', met: ({ preorder }) => preorder.includes(-20000) && preorder.includes(20000) },
  ],
  hints: [
    'One value of the first note has a place in the tree that you know at once. Which one?',
    'Find this value in the second note. What do the values before it have in common, and what the ones behind it?',
    'You know now how many nodes the left part has. So you can tell where it ends in the first note as well, and both parts are smaller tasks of the same kind.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, first: { type: 'row', label: 'first note' }, second: { type: 'row', label: 'second note' } },
    *steps({ preorder, inorder }) {
      const cells = [6, 9, 2, null, 4, 8, 5]
      const draw = (say, tone = {}, a = {}, b = {}, more) => ({ say, tree: { cells, tone, ...more }, first: { cells: preorder, tone: a }, second: { cells: inorder, tone: b } })
      yield draw('This tree was on the board. You do not get to see it, only the two notes.', {})
      yield draw('First note: every node before its left and its right part. So the 6 comes first of all.', { now: [0], pair: [1, 4], kept: [2, 5, 6] }, { now: [0], pair: [1, 2], kept: [3, 4, 5] })
      yield draw('Second note: the left part, then the node, then the right part. So the 6 stands between them.', { now: [0], pair: [1, 4], kept: [2, 5, 6] }, {}, { now: [2], pair: [0, 1], kept: [3, 4, 5] })
      yield draw('This tree has the same first note 6, 9, 4, 2, 8, 5. But its second note would begin with a 4.', { bad: [1, 3] }, {}, { bad: [0, 1] }, { cells: [6, 9, 2, 4, null, 8, 5] })
      yield draw('Only one tree fits both notes. Return its root, written level by level as 6, 9, 2, gap, 4, 8, 5.', { good: [0, 1, 2, 4, 5, 6] })
    },
  },
  hidden: [
    { name: 'Nothing on the board', in: { preorder: [], inorder: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One node', in: { preorder: [7], inorder: [7] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A line to the left', in: { preorder: [4, 3, 2, 1], inorder: [1, 2, 3, 4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A line to the right', in: { preorder: [1, 2, 3, 4], inorder: [1, 2, 3, 4] }, breaks: 'Code that takes the place in the whole note for the size of the left part.', catches: ['Takes the place in the whole note for the size of the left part'] },
    { name: 'Zigzag', in: { preorder: [5, 1, 4, 2, 3], inorder: [1, 2, 3, 4, 5] }, breaks: 'Code that takes the place in the whole note for the size of the left part.', catches: ['Takes the place in the whole note for the size of the left part'] },
    { name: 'Full, three levels', in: { preorder: [1, 2, 3, 4, 5, 6, 7], inorder: [3, 2, 4, 1, 6, 5, 7] }, breaks: 'Code that hangs smaller values on the left and larger ones on the right.', catches: ['Takes the place in the whole note for the size of the left part', 'Hangs smaller values on the left and larger ones on the right', 'Uses up the first note, but builds the right part first', 'Goes back up by one node only'] },
    { name: 'Far down on the left, then right', in: { preorder: [9, 8, 7, 6, 20], inorder: [6, 7, 8, 9, 20] }, breaks: 'Code that uses up the first note, but builds the right part first.', catches: ['Uses up the first note, but builds the right part first', 'Goes back up by one node only'] },
    { name: 'Smallest and largest value', in: { preorder: [0, 20000, -20000], inorder: [20000, 0, -20000] }, breaks: 'Code that goes back up by one node only.', catches: ['Hangs smaller values on the left and larger ones on the right', 'Uses up the first note, but builds the right part first', 'Goes back up by one node only'] },
    { name: 'A line with 500 levels', in: notes(leftLine(500), from(0, 500).map((i) => (i * 7) % 500)), breaks: 'Code that hangs smaller values on the left and larger ones on the right.', catches: ['Hangs smaller values on the left and larger ones on the right'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that uses up the first note, but builds the right part first.', catches: ['Hangs smaller values on the left and larger ones on the right', 'Uses up the first note, but builds the right part first', 'Goes back up by one node only'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that goes back up by one node only, or that hangs smaller values on the left and larger ones on the right.', catches: ['Hangs smaller values on the left and larger ones on the right', 'Uses up the first note, but builds the right part first', 'Goes back up by one node only'] },
  ],
  random(r, n = r.int(0, 8)) {
    return notes(r.tree(n, 1, 1), n > 8 ? r.shuffle(from(0, n)) : r.shuffle(from(1, 30)).slice(0, n))
  },
  worst: (n) => notes(deep(n), from(0, n)),

  approaches: [
    {
      id: 'search',
      name: 'Search each root in the second note',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'For every node its part of the second note is searched. On one level all parts together have at most n values, and there are h levels.',
      idea: [
        'The first value of the first note is the root. Look for it in the second note. All values before it belong to the left part, all behind it to the right part.',
        'Count the values before it. In the first note the left part comes right after the root and has just as many values. So you know for both parts where they stand in both notes, and you build them in the same way.',
      ],
      right: 'Each part of the tree stands in one piece in both notes, since both pupils finished a part before they went on. In the first note this piece begins with the root of the part. In the second note the root divides it into left and right. So the pieces handed on are the right ones, and each has at least one value less. An empty piece is a gap.',
      use: 'To understand the task, and good enough for a tree with few levels. For a deep one the search costs too much.',
      views: { first: { type: 'row', label: 'first note' }, second: { type: 'row', label: 'second note' }, tree: { type: 'tree', label: 'tree so far' } },
      *steps({ preorder, inorder }) {
        const kids = preorder.map(() => [null, null]), done = []
        const draw = (at, say, vars, a = {}, b = {}, tree = {}, part) => ({ at, say, vars, first: { cells: preorder, ...a }, second: { cells: inorder, ...(part ? { span: { part } } : {}), ...b }, tree: { cells: done.length ? preorder : [], kids: done.length ? kids : [], root: done.length ? 0 : null, tone: tree } })
        if (!preorder.length) { yield draw('gap', 'Both notes are empty, so the tree is empty.', {}); return [] }
        function* build(p, a, b) {
          if (a === b) return null
          done.push(p)
          const at = inorder.indexOf(preorder[p], a)
          return { p, a, b, at }
        }
        const todo = [[0, 0, preorder.length, null, 0]]
        while (todo.length) {
          const [p, a, b, parent, side] = todo.pop(), node = yield* build(p, a, b), x = preorder[p]
          if (parent !== null) kids[parent][side] = p
          const place = parent === null ? 'is the root of the whole tree' : `hangs on the ${side ? 'right' : 'left'} of ${preorder[parent]}`
          if (b - a === 1) {
            yield draw(['root', 'find', 'gap'], `This part has only ${x}. It ${place}, and there is nothing below it.`, { from: a, to: b }, { at: { p } }, { tone: { now: [a] } }, { now: [p] }, [a, b - 1])
            continue
          }
          const left = node.at - a, right = b - node.at - 1
          yield draw('root', `Take the part ${inorder.slice(a, b).join(', ')} of the second note. ${parent === null ? 'Which node is the root? The first note begins with it: ' : 'The first note names '}${x}${parent === null ? '.' : ` before all the others, so ${x} ${place}.`}`, { from: a, to: b }, { at: { p }, tone: { now: [p], pair: from(p + 1, p + b - a) } }, { tone: { pair: from(a, b) } }, { now: [p] }, [a, b - 1])
          yield draw('find', `Search for ${x} in this part. It stands at place ${node.at}, with ${left || 'nothing'} on its left and ${right || 'nothing'} on its right.`, { from: a, to: b, at: node.at, left }, { at: { p }, tone: { good: from(p + 1, p + 1 + left), kept: from(p + 1 + left, p + b - a) } }, { tone: { now: [node.at], good: from(a, node.at), kept: from(node.at + 1, b) } }, { now: [p] }, [a, b - 1])
          if (right) todo.push([p + 1 + left, node.at + 1, b, p, 1])
          if (left) todo.push([p + 1, a, node.at, p, 0])
        }
        yield draw('end', 'Every value has its place. Return the root.', {}, {}, {}, { good: from(0, preorder.length) })
        return level(preorder, kids)
      },
      code: {
        python: `
def rebuild_tree(preorder, inorder):
    def build(p, start, end):
        if start == end:
            return None                   #@ gap
        node = TreeNode(preorder[p])      #@ root
        at = start
        while inorder[at] != node.value:  #@ find
            at += 1                       #@ find
        left = at - start                 #@ find
        node.left = build(p + 1, start, at)
        node.right = build(p + 1 + left, at + 1, end)
        return node

    return build(0, 0, len(preorder))     #@ end
`,
        js: `
function rebuildTree(preorder, inorder) {
  function build(p, from, to) {
    if (from === to) return null;             //@ gap
    const node = new TreeNode(preorder[p]);   //@ root
    let at = from;
    while (inorder[at] !== node.value) at++;  //@ find
    const left = at - from;                   //@ find
    node.left = build(p + 1, from, at);
    node.right = build(p + 1 + left, at + 1, to);
    return node;
  }
  return build(0, 0, preorder.length);        //@ end
}
`,
        java: `
class Solution {
  static TreeNode build(int[] preorder, int[] inorder, int p, int from, int to) {
    if (from == to) return null;                             //@ gap
    TreeNode node = new TreeNode(preorder[p]);               //@ root
    int at = from;
    while (inorder[at] != node.value) at++;                  //@ find
    int left = at - from;                                    //@ find
    node.left = build(preorder, inorder, p + 1, from, at);
    node.right = build(preorder, inorder, p + 1 + left, at + 1, to);
    return node;
  }

  static TreeNode rebuildTree(int[] preorder, int[] inorder) {
    return build(preorder, inorder, 0, 0, preorder.length);  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* build(const vector<int>& preorder, const vector<int>& inorder,
                int p, int from, int to) {
  if (from == to) return nullptr;                          //@ gap
  TreeNode* node = new TreeNode(preorder[p]);              //@ root
  int at = from;
  while (inorder[at] != node->value) at++;                 //@ find
  int left = at - from;                                    //@ find
  node->left = build(preorder, inorder, p + 1, from, at);
  node->right = build(preorder, inorder, p + 1 + left, at + 1, to);
  return node;
}

TreeNode* rebuildTree(const vector<int>& preorder, const vector<int>& inorder) {
  return build(preorder, inorder, 0, 0, preorder.size());  //@ end
}
`,
      },
    },
    {
      id: 'table',
      name: 'Look the places up in a table',
      time: 'O(n)', space: 'O(n)',
      cost: 'Filling the table takes one walk over the second note. After that each node needs a single look. The table has n entries.',
      idea: [
        'Only the search was slow. No value occurs twice, so write down once where each value stands in the second note. Then a single look is enough.',
        'The first note can be used up from the front, value by value. The left part is built first and takes exactly the values that belong to it. After that the next value is the root of the right part, without any counting.',
      ],
      right: 'The calls create the nodes in the order root, left part, right part. That is the order of the first note, so the next unused value is always the right one. Where a part ends is known from the second note: when no place is left between its two ends, the call returns a gap and takes no value.',
      use: 'The usual way. Mind the order: whoever builds the right part first has to read the first note differently.',
      views: { first: { type: 'row', label: 'first note' }, second: { type: 'row', label: 'second note, with places' }, tree: { type: 'tree', label: 'tree so far' } },
      *steps({ preorder, inorder }) {
        const kids = preorder.map(() => [null, null]), n = preorder.length, place = new Map(inorder.map((x, i) => [x, i]))
        let next = 0
        const draw = (at, say, vars, b = {}, tree = {}, part) => ({ at, say, vars: { next, ...vars }, first: { cells: preorder, at: { next }, tone: { kept: from(0, next) } }, second: { cells: inorder, tone: b, ...(part ? { span: { part } } : {}) }, tree: { cells: next ? preorder : [], kids: next ? kids : [], root: next ? 0 : null, tone: tree } })
        yield draw('table', n ? 'Write down for each value of the second note at which place it stands. Then nobody has to search.' : 'Both notes are empty, so the table stays empty.', {}, { pair: from(0, n) })
        function* build(a, b, parent, side) {
          if (a === b) {
            if (parent !== null) yield draw('gap', `No place is left ${side ? 'behind' : 'before'} ${preorder[parent]} in its part. So it has no ${side ? 'right' : 'left'} child, and no value is used up.`, { from: a, to: b }, { now: [place.get(preorder[parent])] }, { now: [parent] })
            return null
          }
          const me = next++, x = preorder[me], at = place.get(x)
          if (parent !== null) kids[parent][side] = me
          yield draw(['root', 'find'], `The next value is ${x}, ${parent === null ? 'the root' : `so it hangs on the ${side ? 'right' : 'left'} of ${preorder[parent]}`}. The table says: place ${at}. ${at > a ? `Before it ${at - a === 1 ? 'stands' : 'stand'} ${inorder.slice(a, at).join(', ')}` : 'Nothing stands before it'}${b > at + 1 ? `, behind it ${inorder.slice(at + 1, b).join(', ')}` : ', nothing behind it'}.`, { from: a, to: b, at }, { now: [at], good: from(a, at), kept: from(at + 1, b) }, { now: [me] }, [a, b - 1])
          yield* build(a, at, me, 0)
          yield* build(at + 1, b, me, 1)
          return me
        }
        yield* build(0, n, null, 0)
        yield draw('end', n ? 'The first note is used up and every gap is known. Return the root.' : 'There is no node. Return the empty tree.', {}, {}, { good: from(0, n) })
        return level(preorder, kids)
      },
      code: {
        python: `
def rebuild_tree(preorder, inorder):
    place = {x: i for i, x in enumerate(inorder)}  #@ table
    values = iter(preorder)

    def build(start, end):
        if start == end:
            return None                            #@ gap
        node = TreeNode(next(values))              #@ root
        at = place[node.value]                     #@ find
        node.left = build(start, at)
        node.right = build(at + 1, end)
        return node

    return build(0, len(inorder))                  #@ end
`,
        js: `
function rebuildTree(preorder, inorder) {
  const place = new Map(inorder.map((x, i) => [x, i]));  //@ table
  let next = 0;
  function build(from, to) {
    if (from === to) return null;                        //@ gap
    const node = new TreeNode(preorder[next++]);         //@ root
    const at = place.get(node.value);                    //@ find
    node.left = build(from, at);
    node.right = build(at + 1, to);
    return node;
  }
  return build(0, inorder.length);                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  private int next = 0;
  private final Map<Integer, Integer> place = new HashMap<>();

  TreeNode build(int[] preorder, int from, int to) {
    if (from == to) return null;                                          //@ gap
    TreeNode node = new TreeNode(preorder[next++]);                       //@ root
    int at = place.get(node.value);                                       //@ find
    node.left = build(preorder, from, at);
    node.right = build(preorder, at + 1, to);
    return node;
  }

  static TreeNode rebuildTree(int[] preorder, int[] inorder) {
    Solution s = new Solution();
    for (int i = 0; i < inorder.length; i++) s.place.put(inorder[i], i);  //@ table
    return s.build(preorder, 0, inorder.length);                          //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <unordered_map>
#include <vector>
using namespace std;

TreeNode* rebuildTree(vector<int> preorder, vector<int> inorder) {
  unordered_map<int, int> place;
  for (int i = 0; i < (int)inorder.size(); i++) place[inorder[i]] = i;  //@ table
  int next = 0;
  function<TreeNode*(int, int)> build = [&](int from, int to) -> TreeNode* {
    if (from == to) return nullptr;                                     //@ gap
    TreeNode* node = new TreeNode(preorder[next++]);                    //@ root
    int at = place[node->value];                                        //@ find
    node->left = build(from, at);
    node->right = build(at + 1, to);
    return node;
  };
  return build(0, inorder.size());                                      //@ end
}
`,
      },
    },
    {
      id: 'stack',
      name: 'Grow the tree node by node with a stack',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every node is put on the stack once and taken off at most once, and the place in the second note only moves forward. The stack holds at most one node per level.',
      idea: [
        'Take the values from the first note one after the other. As long as you only go down to the left, each new one hangs on the left of the one before. The second note says when that is over: its first value is the node at which the way to the left ends.',
        'Keep a stack, a pile that is emptied from the top, with the nodes whose right side is still open. If the top one is the node that is due in the second note, its left part is complete. Take it off, go one place on in the second note, and look at the new top one.',
        'The next value then hangs on the right of the node taken off last. If none was taken off, it hangs on the left of the top one.',
      ],
      right: 'In the second note a node is due when its whole left part is through. So as long as the top one is not due, its left part is not finished, and the next value of the first note can only be there. If it is due, the next value lies to the right of it or of a node above. All nodes that are due one after the other have no right part, except the last of them. So the new value belongs there.',
      use: 'When a tree may be very deep, or when the notes arrive piece by piece. It needs neither a table nor open calls, but it takes longer to understand.',
      views: { first: { type: 'row', label: 'first note' }, second: { type: 'row', label: 'second note' }, tree: { type: 'tree', label: 'tree so far, open ones marked' } },
      *steps({ preorder, inorder }) {
        const kids = preorder.map(() => [null, null]), n = preorder.length, stack = []
        let due = 0, count = 0
        const draw = (at, say, vars, tree = {}, open = true) => ({ at, say, vars: { due, ...vars }, first: { cells: preorder, tone: { kept: from(0, count - 1), now: count ? [count - 1] : [] } }, second: { cells: inorder, at: { due }, tone: { kept: from(0, due) } }, tree: { cells: count ? preorder : [], kids: count ? kids : [], root: count ? 0 : null, tone: { ...(open ? { pair: stack } : {}), ...tree } } })
        if (!n) { yield draw('begin', 'Both notes are empty, so the tree is empty.', {}); return [] }
        stack.push(0)
        count = 1
        yield draw('begin', `The root is ${preorder[0]}. Where does the next value hang? The second note helps. It begins with ${inorder[0]}, the node at which the way to the left ends. So ${inorder[0]} is due.`, {}, { now: [0] })
        for (let i = 1; i < n; i++) {
          let last = null
          const off = []
          while (stack.length && preorder[stack.at(-1)] === inorder[due]) { last = stack.pop(); off.push(preorder[last]); due++ }
          if (last !== null) yield draw('off', `${off.length === 1 ? `${off[0]} is due, so its left part is complete. Take it` : `${off.join(', then ')} are due one after the other. Take them`} off the stack. Now ${inorder[due]} is due.`, { last: preorder[last] }, { now: [last] })
          const parent = last ?? stack.at(-1)
          kids[parent][last === null ? 0 : 1] = i
          stack.push(i)
          count++
          yield draw(last === null ? 'left' : 'right', last === null ? `${preorder[parent]} is not due yet, because ${inorder[due]} is. So the next value ${preorder[i]} hangs on its left.` : `The next value ${preorder[i]} hangs on the right of ${preorder[parent]}, the last one taken off.`, last === null ? {} : { last: preorder[last] }, { now: [i] })
        }
        yield draw('end', 'The first note is used up. What is still open has no further child. Return the root.', {}, { good: from(0, n) }, false)
        return level(preorder, kids)
      },
      code: {
        python: `
def rebuild_tree(preorder, inorder):
    if not preorder:
        return None
    root = TreeNode(preorder[0])                          #@ begin
    stack, due = [root], 0                                #@ begin
    for value in preorder[1:]:
        node, last = TreeNode(value), None
        while stack and stack[-1].value == inorder[due]:  #@ off
            last = stack.pop()                            #@ off
            due += 1                                      #@ off
        if last:
            last.right = node                             #@ right
        else:
            stack[-1].left = node                         #@ left
        stack.append(node)
    return root                                           #@ end
`,
        js: `
function rebuildTree(preorder, inorder) {
  if (!preorder.length) return null;
  const root = new TreeNode(preorder[0]), stack = [root];                     //@ begin
  let due = 0;
  for (let i = 1; i < preorder.length; i++) {
    const node = new TreeNode(preorder[i]);
    let last = null;
    while (stack.length && stack[stack.length - 1].value === inorder[due]) {  //@ off
      last = stack.pop();                                                     //@ off
      due++;                                                                  //@ off
    }
    if (last) last.right = node;                                              //@ right
    else stack[stack.length - 1].left = node;                                 //@ left
    stack.push(node);
  }
  return root;                                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode rebuildTree(int[] preorder, int[] inorder) {
    if (preorder.length == 0) return null;
    TreeNode root = new TreeNode(preorder[0]);                          //@ begin
    Deque<TreeNode> stack = new ArrayDeque<>();
    stack.push(root);                                                   //@ begin
    int due = 0;
    for (int i = 1; i < preorder.length; i++) {
      TreeNode node = new TreeNode(preorder[i]), last = null;
      while (!stack.isEmpty() && stack.peek().value == inorder[due]) {  //@ off
        last = stack.pop();                                             //@ off
        due++;                                                          //@ off
      }
      if (last != null) last.right = node;                              //@ right
      else stack.peek().left = node;                                    //@ left
      stack.push(node);
    }
    return root;                                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* rebuildTree(const vector<int>& preorder, const vector<int>& inorder) {
  if (preorder.empty()) return nullptr;
  TreeNode* root = new TreeNode(preorder[0]);                        //@ begin
  vector<TreeNode*> stack{root};                                     //@ begin
  int due = 0;
  for (int i = 1; i < (int)preorder.size(); i++) {
    TreeNode *node = new TreeNode(preorder[i]), *last = nullptr;
    while (!stack.empty() && stack.back()->value == inorder[due]) {  //@ off
      last = stack.back();                                           //@ off
      stack.pop_back();                                              //@ off
      due++;                                                         //@ off
    }
    if (last) last->right = node;                                    //@ right
    else stack.back()->left = node;                                  //@ left
    stack.push_back(node);
  }
  return root;                                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the place in the whole note for the size of the left part',
      js: `
function rebuildTree(preorder, inorder) {
  function build(p, from, to) {
    if (from >= to || p >= preorder.length) return null;
    const node = new TreeNode(preorder[p]), at = inorder.indexOf(node.value);
    node.left = build(p + 1, from, at);
    node.right = build(p + 1 + at, at + 1, to);
    return node;
  }
  return build(0, 0, preorder.length);
}
`,
    },
    {
      name: 'Hangs smaller values on the left and larger ones on the right',
      js: `
function rebuildTree(preorder) {
  let root = null;
  for (const value of preorder) {
    const node = new TreeNode(value);
    if (!root) { root = node; continue; }
    let at = root;
    for (;;) {
      const side = value < at.value ? 'left' : 'right';
      if (!at[side]) { at[side] = node; break; }
      at = at[side];
    }
  }
  return root;
}
`,
    },
    {
      name: 'Uses up the first note, but builds the right part first',
      js: `
function rebuildTree(preorder, inorder) {
  const place = new Map(inorder.map((x, i) => [x, i]));
  let next = 0;
  function build(from, to) {
    if (from >= to || next >= preorder.length) return null;
    const node = new TreeNode(preorder[next++]), at = place.get(node.value);
    node.right = build(at + 1, to);
    node.left = build(from, at);
    return node;
  }
  return build(0, inorder.length);
}
`,
    },
    {
      name: 'Goes back up by one node only',
      js: `
function rebuildTree(preorder, inorder) {
  if (!preorder.length) return null;
  const root = new TreeNode(preorder[0]), stack = [root];
  let due = 0;
  for (const value of preorder.slice(1)) {
    const node = new TreeNode(value);
    if (stack.length && stack[stack.length - 1].value === inorder[due]) {
      stack.pop().right = node;
      due++;
    } else if (stack.length) stack[stack.length - 1].left = node;
    stack.push(node);
  }
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up place and size', text: 'The place of the root in the second note is counted from the front of the whole note. The size of the left part is counted from where this part begins: `at - from`. At the topmost node both are the same, so the mistake shows only further down.', wrong: 'Takes the place in the whole note for the size of the left part', shows: { preorder: [1, 2, 3], inorder: [1, 2, 3] } },
    { title: 'Sorting the values', text: 'A binary tree is not always a search tree. Here the values are only names, and nothing says that smaller ones hang on the left. The second note alone tells the sides.', wrong: 'Hangs smaller values on the left and larger ones on the right', shows: { preorder: [1, 2], inorder: [2, 1] } },
    { title: 'Building the parts in the wrong order', text: 'If the first note is used up from the front, the left part has to come first, because its values stand there first. With a third kind of note, left, right, root, it would be the other way round and from the back.', wrong: 'Uses up the first note, but builds the right part first', shows: { preorder: [1, 2, 3], inorder: [2, 1, 3] } },
    { title: 'Going up a single step', text: 'After a left part is finished, several nodes can be due in a row. All of them have to leave the stack before the next value is hung on.', wrong: 'Goes back up by one node only', shows: { preorder: [3, 2, 1, 4], inorder: [1, 2, 3, 4] } },
  ],
  questions: [
    { q: 'Would one of the two notes be enough?', a: 'No. The first note tells the root but not where the left part ends. The second one gives left and right but not the root. The samples with 3 and 5 show it: the same first note, two different trees.' },
    { q: 'Which other pairs of notes are enough?', a: 'The second note together with the order left, right, node works in the same way, read from the back. Without the second note it fails: with a single child you cannot tell on which side it hangs.' },
    { q: 'What if values may occur twice?', a: 'Then it is no longer clear which of the equal places in the second note is meant, and several trees may fit. That is why the task says that no value occurs twice.' },
    { q: 'How do you check your result?', a: 'Walk through the tree you built in both orders and compare with the notes. This takes O(n) and finds any mistake, because only one tree fits both.' },
    { q: 'What is this good for outside of exercises?', a: 'It shows what has to be saved so that a tree can be restored: the order alone is not enough, its shape is needed too. Two notes give it, or a single one in which the gaps are written down as well.' },
  ],
  related: ['inorder-walk-of-a-tree', 'is-a-tree-its-own-mirror'],
}
