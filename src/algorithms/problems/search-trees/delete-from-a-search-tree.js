// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// The way back: a tree as a list, level by level
const levels = (cells, kids, root) => {
  const out = [], waiting = [root]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
// Rising numbers as a search tree, level by level. top(lo, hi) says which place of a part comes on top.
const treeFrom = (sorted, top) => {
  const out = [], waiting = [[0, sorted.length - 1]]
  for (const [lo, hi] of waiting) {
    if (lo > hi) { out.push(null); continue }
    const middle = top(lo, hi)
    out.push(sorted[middle])
    waiting.push([lo, middle - 1], [middle + 1, hi])
  }
  while (out.at(-1) === null) out.pop()
  return out
}
// The first value that stands on the wrong side of a node above it
const misplaced = (cells) => {
  const kids = kidsOf(cells), waiting = cells.length ? [[0, -Infinity, Infinity]] : []
  for (const [i, low, high] of waiting) {
    if (cells[i] <= low || cells[i] >= high) return cells[i]
    const [l, r] = kids[i]
    if (l !== null) waiting.push([l, low, cells[i]])
    if (r !== null) waiting.push([r, cells[i], high])
  }
  return undefined
}
const height = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
const numbers = (n) => (n === 1 ? 'one number' : `${n} numbers`)

export default {
  rank: 275,
  title: 'Delete from a search tree',
  known: ['BST deletion', 'Hibbard deletion'],
  also: ['delete node in a BST', 'remove a value from a binary search tree'],
  level: 'medium',
  sections: ['binary-trees'],
  tags: ['tree', 'recursion', 'binary search'],
  topics: ['bst', 'trees', 'balanced-trees'],
  about: 'Take a number out of a search tree so that the order stays right, also when two branches hang below its node.',

  task: [
    'The numbers of all free lockers in a swimming bath hang in a search tree: smaller numbers on the left of a node, larger ones on the right. Somebody takes the locker `value`, so this number has to leave the tree.',
    'You get the `root` and the `value`. Return the root of a search tree that holds all other numbers. Its shape is up to you, every search tree with the right numbers is accepted. If the number is not in the tree, nothing has to be done. An empty tree stays empty. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'removeValue',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: -1000000000, max: 1000000000, least: 0, upTo: 50000, most: 11 },
      value: { type: 'int', label: 'Number to take out', min: -1000000000, max: 1000000000 },
    },
    gives: 'tree',
    valid({ root }) {
      const odd = misplaced(root)
      return odd === undefined ? undefined : `Search tree: ${odd} does not fit where it stands. Smaller values belong on the left, larger ones on the right.`
    },
  },
  same(got, want, { root, value }) {
    const cells = got ?? [], rest = (list) => list.filter((x) => x !== null).sort((a, b) => a - b), wanted = rest(root).filter((x) => x !== value), found = rest(cells)
    return misplaced(cells) === undefined && found.length === wanted.length && found.every((x, i) => x === wanted[i])
  },
  examples: [
    { in: { root: [40, 18, 62, 10, 27, null, 70, null, null, 22, 33, null, null, null, 24], value: 18 }, out: [40, 22, 62, 10, 27, null, 70, null, null, 24, 33], why: 'Below the 18 hang two branches. The 22 can take its place: it is larger than the 10 and smaller than the 24, 27 and 33.' },
    { in: { root: [6, 3, 9, null, 5], value: 3 }, out: [6, 5, 9], why: 'Only one branch hangs below the 3. It moves up as it is.' },
    { in: { root: [6, 3, 9], value: 9 }, out: [6, 3], why: 'The 9 is a leaf. Nothing hangs below it, so it can be cut off.' },
    { in: { root: [6, 3, 9], value: 4 }, out: [6, 3, 9], why: 'The 4 is not in the tree. All numbers stay.' },
  ],
  limits: [
    { is: '0 to 50,000 nodes', so: 'Building the whole tree again would touch 50,000 nodes in order to take out a single number.' },
    { is: 'At most 500 levels', so: 'Everything that has to change lies on one way down, so 500 steps are enough.', met: ({ root }) => height(root) === 500 },
    { is: 'Different numbers between -1,000,000,000 and 1,000,000,000' },
  ],
  hints: [
    'Begin with the easy cases. What do you do if the node is a leaf? What if only one branch hangs below it?',
    'With two branches, somebody has to take the place of the number. It must be larger than everything on the left and smaller than the rest on the right. Which numbers fulfil that?',
    'The smallest number of the right branch fits. It stands at the end of a way that always goes left. What can still hang below it, and on which side?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells }) {
      const kids = kidsOf(cells), change = (list) => kids.map((k, i) => list[i] ?? k)
      yield { say: 'The 18 has to leave this search tree. It has two branches below it, the 10 and the 27.', tree: { cells, kids, tone: { bad: [1], pair: [3, 4] } } }
      yield { say: 'Cutting it off with all that hangs below would lose the 10, 22, 24, 27 and 33. They have to stay.', tree: { cells, kids: change({ 0: [null, 2] }), tone: { now: [0] } } }
      yield { say: 'Putting the 27 into its place and the 10 below it on the left has no room: the 22 hangs there already.', tree: { cells, kids, tone: { bad: [4], pair: [3, 9] } } }
      yield { say: 'This tree is right: the 18 is gone, all others are there, and the order holds at every node.', tree: { cells, kids: change({ 0: [9, 2], 9: [3, 4], 4: [14, 10] }), tone: { good: [9, 14] } } }
      yield { say: 'Other shapes are right as well. What counts is the order, and that no other number is lost.', tree: { cells, kids: change({ 0: [3, 2], 3: [null, 4] }), tone: { good: [3, 4, 9, 10, 14] } } }
    },
  },
  cases: [
    { name: 'An empty tree', in: { root: [], value: 1 } },
    { name: 'The only node', in: { root: [5], value: 5 } },
    { name: 'The root with two branches', in: { root: [4, 2, 6, 1, 3, 5, 7], value: 4 } },
    { name: 'The root with one branch', in: { root: [40, null, 60, 50, 70], value: 40 } },
    { name: 'The next larger number is the child', in: { root: [4, 2, 6, 1, 3, null, 7], value: 4 } },
    { name: 'The next larger number has a branch', in: { root: [4, 2, 9, null, null, 5, null, null, 7, 6, 8], value: 4 } },
    { name: 'The next smaller number has a branch', in: { root: [5, 4, 6, 1, null, null, 7, null, 2], value: 5 } },
    { name: 'Not there, larger than all', in: { root: [40, 20, 60], value: 99 } },
    { name: 'Smallest and largest number', in: { root: [0, -1000000000, 1000000000], value: -1000000000 } },
    { name: 'The largest number, a leaf', in: { root: [5, null, 1000000000], value: 1000000000 } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 9)) {
    let x = -4
    const sorted = r.list(n, () => { x += r.int(1, 4); return x })
    return { root: treeFrom(sorted, r.int), value: n && r.chance(0.85) ? r.pick(sorted) : r.int(-6, 40) }
  },
  // The largest numbers form a branch of 484 nodes, the rest hangs below it in 16 levels. The last node of the branch goes.
  worst(n) {
    const long = Math.min(484, Math.ceil(n / 8))
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 2 * i), (lo, hi) => (hi >= n - long ? hi : (lo + hi) >> 1)), value: 2 * ((n - long - 1) >> 1) }
  },

  approaches: [
    {
      id: 'build-anew',
      name: 'Write the others down and build a new tree',
      time: 'O(n)', space: 'O(n)',
      cost: 'All n nodes are read, and all but one are placed again, although only one number leaves.',
      idea: [
        'Read the tree from left to right: that gives the numbers in rising order. Leave out the one that has to go.',
        'Build a new search tree from the list. The number in the middle goes on top, the smaller half becomes its left side, the larger half its right side. Do the same with each half.',
      ],
      right: 'The list holds all numbers except `value`. Whatever stands before the middle is smaller, whatever stands behind it is larger. So the order holds at the top node, and since each half is built in the same way, at all nodes below.',
      use: 'When many numbers have to go at the same time, or when the tree has grown into long branches and needs a new shape anyway.',
      views: { tree: { type: 'tree', label: 'tree' }, rest: { type: 'row', label: 'numbers that stay, in rising order', index: false } },
      *steps({ root, value }) {
        const kids = kidsOf(root), order = []
        const read = (i) => { if (i !== null) { read(kids[i][0]); order.push(i); read(kids[i][1]) } }
        read(root.length ? 0 : null)
        const gone = order.filter((i) => root[i] === value), rest = order.map((i) => root[i]).filter((x) => x !== value)
        yield { at: 'read', say: !root.length ? 'The tree is empty, so there is nothing to read.' : `${value} has to go. Read all numbers from left to right, they come in rising order. ${gone.length ? `Leave out ${value}.` : `${value} is not among them.`}`, vars: { value }, tree: { cells: root, tone: { bad: gone, kept: order.filter((i) => root[i] !== value) } }, rest: { cells: rest, tone: {} } }
        const cells = [], branches = []
        let parts = rest.length ? [[0, rest.length - 1, null, 0]] : []
        for (let round = 0; parts.length; round++) {
          const next = [], placed = [], fresh = []
          for (const [lo, hi, up, side] of parts) {
            const middle = (lo + hi) >> 1, i = cells.length
            cells.push(rest[middle]); branches.push([null, null])
            if (up !== null) branches[up][side] = i
            placed.push(middle); fresh.push(i)
            if (lo < middle) next.push([lo, middle - 1, i, 0])
            if (middle < hi) next.push([middle + 1, hi, i, 1])
          }
          const list = placed.map((p) => rest[p]).join(', ')
          yield { at: 'top', say: round ? `${placed.length === 1 ? `One number is left. Hang ${list} where it belongs` : `${placed.length} parts are left. The middle of each part goes on top of it: ${list}`}.` : `Now build a new tree from ${numbers(rest.length)}. The middle one, ${list}, goes on top: the smaller ones belong on its left, the larger ones on its right.`, vars: { value }, tree: { cells, kids: branches, tone: { good: fresh } }, rest: { cells: rest, tone: { gone: cells.map((x) => rest.indexOf(x)).filter((p) => !placed.includes(p)), good: placed } } }
          parts = next
        }
        yield { at: 'done', say: rest.length ? `Every number has its place in the new tree. ${gone.length ? `The ${value} is gone.` : 'Nothing was lost.'}` : 'No number is left. The answer is the empty tree.', vars: { value }, tree: { cells, kids: branches, tone: { kept: cells.map((_, i) => i) } } }
        return cells.length ? levels(cells, branches, 0) : []
      },
      code: {
        python: `
def remove_value(root, value):
    rest = []

    def read(node):
        if node:
            read(node.left)
            if node.value != value:
                rest.append(node.value)       #@ read
            read(node.right)

    def build(lo, hi):
        if lo > hi:
            return None
        middle = (lo + hi) // 2               #@ top
        node = TreeNode(rest[middle])         #@ top
        node.left = build(lo, middle - 1)
        node.right = build(middle + 1, hi)
        return node

    read(root)
    return build(0, len(rest) - 1)            #@ done
`,
        js: `
function removeValue(root, value) {
  const rest = [];
  read(root, value, rest);
  return build(rest, 0, rest.length - 1);     //@ done
}

function read(node, value, rest) {
  if (!node) return;
  read(node.left, value, rest);
  if (node.value !== value) rest.push(node.value);   //@ read
  read(node.right, value, rest);
}

function build(rest, lo, hi) {
  if (lo > hi) return null;
  const middle = (lo + hi) >> 1;              //@ top
  const node = new TreeNode(rest[middle]);    //@ top
  node.left = build(rest, lo, middle - 1);
  node.right = build(rest, middle + 1, hi);
  return node;
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode removeValue(TreeNode root, int value) {
    List<Integer> rest = new ArrayList<>();
    read(root, value, rest);
    return build(rest, 0, rest.size() - 1);           //@ done
  }

  static void read(TreeNode node, int value, List<Integer> rest) {
    if (node == null) return;
    read(node.left, value, rest);
    if (node.value != value) rest.add(node.value);    //@ read
    read(node.right, value, rest);
  }

  static TreeNode build(List<Integer> rest, int lo, int hi) {
    if (lo > hi) return null;
    int middle = (lo + hi) / 2;                       //@ top
    TreeNode node = new TreeNode(rest.get(middle));   //@ top
    node.left = build(rest, lo, middle - 1);
    node.right = build(rest, middle + 1, hi);
    return node;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void read(TreeNode* node, int value, vector<int>& rest) {
  if (!node) return;
  read(node->left, value, rest);
  if (node->value != value) rest.push_back(node->value);   //@ read
  read(node->right, value, rest);
}

TreeNode* build(const vector<int>& rest, int lo, int hi) {
  if (lo > hi) return nullptr;
  int middle = (lo + hi) / 2;                         //@ top
  TreeNode* node = new TreeNode(rest[middle]);        //@ top
  node->left = build(rest, lo, middle - 1);
  node->right = build(rest, middle + 1, hi);
  return node;
}

TreeNode* removeValue(TreeNode* root, int value) {
  vector<int> rest;
  read(root, value, rest);
  return build(rest, 0, (int)rest.size() - 1);        //@ done
}
`,
      },
    },
    {
      id: 'hang-one-below-the-other',
      name: 'Hang one branch below the other',
      time: 'O(h)', space: 'O(h)',
      growth: false,
      cost: 'h is the number of levels. One step per level down to the number, and from there on down to the smallest one of the right branch. Two arrows change.',
      idea: [
        'Walk down to the number, as in any search. When its node goes, one place becomes free, but two branches are left. So make one branch out of the two.',
        'All numbers of the left branch are smaller than all of the right one. In the right branch the smallest number stands on the far left, and nothing hangs on its left. Hang the whole left branch there.',
        'The right branch, which now holds both, moves up into the free place.',
      ],
      right: 'The left branch comes onto the left of the smallest number of the right one. It is smaller than that number and than every node above it in this branch, so the order holds everywhere. The branch moves to the place where its numbers have been before, on the same side of all nodes further up.',
      use: 'Easy to remember, and right. But the tree grows: the left branch hangs deeper than before, and after many removals long chains appear.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root, value }) {
        const cells = root, kids = kidsOf(root), path = []
        const part = (i) => (i === null ? [] : [i, ...part(kids[i][0]), ...part(kids[i][1])])
        let top = cells.length ? 0 : null, up = null, side = 0, node = top
        const draw = (at, say, tone = {}) => ({ at, say, vars: { value }, tree: { cells, kids: kids.map((k) => [...k]), root: top, tone } })
        while (node !== null && cells[node] !== value) {
          const s = value < cells[node] ? 0 : 1, next = kids[node][s]
          yield draw(s ? 'right' : 'left', `${path.length ? '' : `${value} has to go, so find its node first. `}${value} is ${s ? 'larger' : 'smaller'} than ${cells[node]}, so it can only be on the ${s ? 'right' : 'left'}.`, { kept: [...path], now: [node], pair: next === null ? [] : [next] })
          path.push(node); up = node; side = s; node = next
        }
        if (node === null) {
          yield draw('missing', cells.length ? `There is no node at this place. ${value} is not in the tree, so nothing changes.` : 'The tree is empty, so nothing changes.', { kept: path })
          return [...root]
        }
        const [l, r] = kids[node], put = (i) => { if (up === null) top = i; else kids[up][side] = i }
        if (r === null) {
          yield draw('single', `Here is ${value}. Nothing hangs on its right${l === null ? ' or on its left' : ''}. ${l === null ? 'So it can be cut off.' : `So its left branch, from ${cells[l]} on, moves up into its place.`}`, { bad: [node], pair: part(l) })
          put(l)
        } else {
          yield draw('found', `Here is ${value}. If it goes, one place is free, but ${l === null ? 'only the right branch is' : 'two branches are'} left${l === null ? '. It moves up' : ': make one out of them'}.`, { bad: [node], pair: part(l), good: part(r) })
          let smallest = r
          while (kids[smallest][0] !== null) smallest = kids[smallest][0]
          yield draw('smallest', `From ${cells[r]} go left to the end: ${cells[smallest]} is the smallest number of the right branch. Its left side is always free.`, { bad: [node], pair: part(l), now: [smallest] })
          kids[node][0] = null
          kids[smallest][0] = l
          if (l !== null) yield draw('hang', `Everything from ${cells[l]} on is smaller than ${cells[smallest]}. So the whole left branch may hang on its left.`, { bad: [node], pair: part(l), now: [smallest] })
          put(r)
          yield draw('up', `Now only one branch hangs below ${value}. It moves up into the free place, ${cells[r]} first.`, { good: part(r) })
        }
        const rest = top === null ? [] : levels(cells, kids, top)
        yield draw('back', rest.length ? `${value} is gone, and every other number is still there. The root is ${cells[top]}.` : 'It was the only number. The tree is empty now.', { good: r === null ? part(l) : [r] })
        return rest
      },
      code: {
        python: `
def remove_value(root, value):
    if not root:
        return None                                  #@ missing
    if value < root.value:
        root.left = remove_value(root.left, value)   #@ left
    elif value > root.value:
        root.right = remove_value(root.right, value) #@ right
    elif not root.right:                             #@ found
        return root.left                             #@ single
    else:
        smallest = root.right                        #@ smallest
        while smallest.left:
            smallest = smallest.left                 #@ smallest
        smallest.left = root.left                    #@ hang
        return root.right                            #@ up
    return root                                      #@ back
`,
        js: `
function removeValue(root, value) {
  if (!root) return null;                               //@ missing
  if (value < root.value) {
    root.left = removeValue(root.left, value);          //@ left
  } else if (value > root.value) {
    root.right = removeValue(root.right, value);        //@ right
  } else if (!root.right) {                             //@ found
    return root.left;                                   //@ single
  } else {
    let smallest = root.right;                          //@ smallest
    while (smallest.left) smallest = smallest.left;     //@ smallest
    smallest.left = root.left;                          //@ hang
    return root.right;                                  //@ up
  }
  return root;                                          //@ back
}
`,
        java: `
class Solution {
  static TreeNode removeValue(TreeNode root, int value) {
    if (root == null) return null;                              //@ missing
    if (value < root.value) {
      root.left = removeValue(root.left, value);                //@ left
    } else if (value > root.value) {
      root.right = removeValue(root.right, value);              //@ right
    } else if (root.right == null) {                            //@ found
      return root.left;                                         //@ single
    } else {
      TreeNode smallest = root.right;                           //@ smallest
      while (smallest.left != null) smallest = smallest.left;   //@ smallest
      smallest.left = root.left;                                //@ hang
      return root.right;                                        //@ up
    }
    return root;                                                //@ back
  }
}
`,
        cpp: `
TreeNode* removeValue(TreeNode* root, int value) {
  if (!root) return nullptr;                              //@ missing
  if (value < root->value) {
    root->left = removeValue(root->left, value);          //@ left
  } else if (value > root->value) {
    root->right = removeValue(root->right, value);        //@ right
  } else if (!root->right) {                              //@ found
    return root->left;                                    //@ single
  } else {
    TreeNode* smallest = root->right;                     //@ smallest
    while (smallest->left) smallest = smallest->left;     //@ smallest
    smallest->left = root->left;                          //@ hang
    return root->right;                                   //@ up
  }
  return root;                                            //@ back
}
`,
      },
    },
    {
      id: 'next-larger-moves-in',
      name: 'Let the next larger number move in',
      time: 'O(h)', space: 'O(h)',
      growth: false,
      cost: 'One walk down to the number and further to the next larger one, h levels at most. Then this one is removed below in the same way, which takes no longer than the walk before.',
      idea: [
        'If at most one branch hangs below the node, that branch moves up and all is done.',
        'With two branches the node stays, and only its number is replaced. The new number has to fit between the two branches: larger than all on the left, smaller than all others on the right. That is the smallest number of the right branch, call it `heir`.',
        'Write the number of the heir into the node. Now it stands in the tree twice, so remove it from the right branch. There it has no left child, so this is one of the easy cases.',
      ],
      right: 'The heir comes from the right branch, so it is larger than everything on the left. It is the smallest there, so all others on the right are larger. So the order holds at the node, and nodes further up do not notice, because the heir was on their same side before. Removing it below is easy: with no left child, its right branch just moves up.',
      use: 'The standard way. The tree never becomes deeper by it, which is why balanced trees remove numbers like this too.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root, value }) {
        const cells = [...root], kids = kidsOf(root), path = []
        const part = (i) => (i === null ? [] : [i, ...part(kids[i][0]), ...part(kids[i][1])])
        let top = cells.length ? 0 : null, up = null, side = 0, node = top
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { value, ...vars }, tree: { cells, kids: kids.map((k) => [...k]), root: top, tone } })
        while (node !== null && cells[node] !== value) {
          const s = value < cells[node] ? 0 : 1, next = kids[node][s]
          yield draw(s ? 'right' : 'left', `${path.length ? '' : `${value} has to leave the tree. Where does it stand? `}${value} is ${s ? 'larger' : 'smaller'} than ${cells[node]}, so go to the ${s ? 'right' : 'left'}.`, { kept: [...path], now: [node], pair: next === null ? [] : [next] })
          path.push(node); up = node; side = s; node = next
        }
        if (node === null) {
          yield draw('missing', cells.length ? `The way ends where no node is. ${value} is not in the tree, so all stays as it is.` : 'There is no node, so all stays as it is.', { kept: path })
          return [...root]
        }
        const put = (i) => { if (up === null) top = i; else kids[up][side] = i }
        const only = (l, r) => (l === null ? r : l)
        let [l, r] = kids[node]
        if (l === null || r === null) {
          const rest = only(l, r)
          yield draw(l === null ? 'only-right' : 'only-left', rest === null ? `${value} is a leaf: nothing hangs below it, so nothing has to move.` : `Below ${value} only one branch hangs, from ${cells[rest]} on. It can take the place as it is.`, { bad: [node], pair: part(rest) })
          put(rest)
          yield draw('back', top === null ? 'The tree is empty now.' : rest === null ? `Cut ${value} off. Everything else stays where it is.` : `${cells[rest]} has moved up. It is on the same side of all nodes above as before.`, { good: rest === null ? [] : [rest] })
          return top === null ? [] : levels(cells, kids, top)
        }
        yield draw('two', `Two branches hang below ${value}. The node stays, but it needs a new number: larger than all on the left, smaller than all others on the right.`, { bad: [node], pair: part(l), good: part(r) })
        let heir = r, above = node, s = 1
        while (kids[heir][0] !== null) { above = heir; heir = kids[heir][0]; s = 0 }
        const x = cells[heir], below = kids[heir][1]
        yield draw('heir', `The smallest number on the right fits. Begin at ${cells[r]} and go left to the end: it is ${x}. Call it the heir.`, { bad: [node], pair: part(l), now: [heir] }, { 'heir.value': x })
        cells[node] = x
        yield draw('replace', `Write ${x} into the node. The order is right again, but ${x} is in the tree twice now.`, { good: [node], bad: [heir] }, { 'heir.value': x })
        kids[above][s] = below
        yield draw('again', `Remove the lower ${x} from the right branch. It has no left child, so ${below === null ? 'it can be cut off' : `its only branch, the ${cells[below]}, moves up`}.`, { good: [node, ...(below === null ? [] : [below])] }, { 'heir.value': x })
        yield draw('back', `${value} is gone, all others are there, and no node is deeper than before.`, { good: [node] })
        return levels(cells, kids, top)
      },
      code: {
        python: `
def remove_value(root, value):
    if not root:
        return None                                       #@ missing
    if value < root.value:
        root.left = remove_value(root.left, value)        #@ left
    elif value > root.value:
        root.right = remove_value(root.right, value)      #@ right
    elif not root.left:
        return root.right                                 #@ only-right
    elif not root.right:
        return root.left                                  #@ only-left
    else:                                                 #@ two
        heir = root.right                                 #@ heir
        while heir.left:
            heir = heir.left                              #@ heir
        root.value = heir.value                           #@ replace
        root.right = remove_value(root.right, heir.value) #@ again
    return root                                           #@ back
`,
        js: `
function removeValue(root, value) {
  if (!root) return null;                             //@ missing
  if (value < root.value) {
    root.left = removeValue(root.left, value);        //@ left
  } else if (value > root.value) {
    root.right = removeValue(root.right, value);      //@ right
  } else if (!root.left) {
    return root.right;                                //@ only-right
  } else if (!root.right) {
    return root.left;                                 //@ only-left
  } else {                                            //@ two
    let heir = root.right;                            //@ heir
    while (heir.left) heir = heir.left;               //@ heir
    root.value = heir.value;                          //@ replace
    root.right = removeValue(root.right, heir.value); //@ again
  }
  return root;                                        //@ back
}
`,
        java: `
class Solution {
  static TreeNode removeValue(TreeNode root, int value) {
    if (root == null) return null;                        //@ missing
    if (value < root.value) {
      root.left = removeValue(root.left, value);          //@ left
    } else if (value > root.value) {
      root.right = removeValue(root.right, value);        //@ right
    } else if (root.left == null) {
      return root.right;                                  //@ only-right
    } else if (root.right == null) {
      return root.left;                                   //@ only-left
    } else {                                              //@ two
      TreeNode heir = root.right;                         //@ heir
      while (heir.left != null) heir = heir.left;         //@ heir
      root.value = heir.value;                            //@ replace
      root.right = removeValue(root.right, heir.value);   //@ again
    }
    return root;                                          //@ back
  }
}
`,
        cpp: `
TreeNode* removeValue(TreeNode* root, int value) {
  if (!root) return nullptr;                              //@ missing
  if (value < root->value) {
    root->left = removeValue(root->left, value);          //@ left
  } else if (value > root->value) {
    root->right = removeValue(root->right, value);        //@ right
  } else if (!root->left) {
    return root->right;                                   //@ only-right
  } else if (!root->right) {
    return root->left;                                    //@ only-left
  } else {                                                //@ two
    TreeNode* heir = root->right;                         //@ heir
    while (heir->left) heir = heir->left;                 //@ heir
    root->value = heir->value;                            //@ replace
    root->right = removeValue(root->right, heir->value);  //@ again
  }
  return root;                                            //@ back
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts the node off together with everything below it',
      js: `
function removeValue(root, value) {
  if (!root || root.value === value) return null;
  if (value < root.value) root.left = removeValue(root.left, value);
  else root.right = removeValue(root.right, value);
  return root;
}
`,
    },
    {
      name: 'Lets the right child move up and overwrites its left branch',
      js: `
function removeValue(root, value) {
  if (!root) return null;
  if (value < root.value) root.left = removeValue(root.left, value);
  else if (value > root.value) root.right = removeValue(root.right, value);
  else {
    if (!root.right) return root.left;
    if (root.left) root.right.left = root.left;
    return root.right;
  }
  return root;
}
`,
    },
    {
      name: 'Copies the next larger number up and leaves it below as well',
      js: `
function removeValue(root, value) {
  if (!root) return null;
  if (value < root.value) root.left = removeValue(root.left, value);
  else if (value > root.value) root.right = removeValue(root.right, value);
  else {
    if (!root.left) return root.right;
    if (!root.right) return root.left;
    let heir = root.right;
    while (heir.left) heir = heir.left;
    root.value = heir.value;
  }
  return root;
}
`,
    },
    {
      name: 'Loses the branch below the number that moves up',
      js: `
function removeValue(root, value) {
  if (!root) return null;
  if (value < root.value) root.left = removeValue(root.left, value);
  else if (value > root.value) root.right = removeValue(root.right, value);
  else {
    if (!root.left) return root.right;
    if (!root.right) return root.left;
    let above = root, heir = root.right;
    while (heir.left) { above = heir; heir = heir.left; }
    root.value = heir.value;
    if (above === root) root.right = null; else above.left = null;
  }
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting what hangs below', text: 'Setting the arrow of the parent to nothing removes one number, and with it the whole part below. That is right only for a leaf.', wrong: 'Cuts the node off together with everything below it', shows: { root: [5, 3, 8, 2], value: 3 } },
    { title: 'Letting the right child move up at once', text: 'The right child may have a left branch of its own. If the other branch is hung over it, these numbers are lost. Go left until there is really nothing.', wrong: 'Lets the right child move up and overwrites its left branch', shows: { root: [5, 3, 8, null, null, 7], value: 5 } },
    { title: 'Leaving the heir in its old place', text: 'Copying its number up is only half of the work. The node below still holds it, so it would be in the tree twice.', wrong: 'Copies the next larger number up and leaves it below as well', shows: { root: [5, 3, 8], value: 5 } },
    { title: 'Cutting off the heir like a leaf', text: 'The heir has no left child, but it can have a right one. That branch has to move up into its place.', wrong: 'Loses the branch below the number that moves up', shows: { root: [5, 3, 7, null, null, null, 9], value: 5 } },
    { title: 'Returning nothing useful for the root', text: 'If the root itself is removed, the tree has a new root. The caller only learns of it if you return it and the caller uses what comes back.' },
  ],
  questions: [
    { q: 'Could the next smaller number move in instead?', a: 'Yes. The largest number of the left branch fits just as well, everything is mirrored. Some programs take turns, so that one side does not become thin after many removals.' },
    { q: 'Why does the heir never have a left child?', a: 'A left child would be smaller than the heir and still belong to the right branch. Then the heir would not have been the smallest number there.' },
    { q: 'Is it enough to mark a node as deleted?', a: 'Often it is, and it is quick. The node stays as a signpost but no longer counts as a number. After many removals the tree is full of dead nodes, so then it is built anew.' },
    { q: 'What do balanced trees do after a removal?', a: 'They remove in the same way and then look at the heights on the way back up. Where one side has become too short, a few nodes are turned.' },
  ],
  related: ['insert-into-a-search-tree', 'search-in-a-search-tree', 'balanced-search-tree-from-a-sorted-list', 'turn-a-tree-at-a-node'],
}
