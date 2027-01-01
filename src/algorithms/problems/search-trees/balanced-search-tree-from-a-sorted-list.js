const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// The way back: a tree as a list, level by level
const levels = (cells, kids) => {
  const out = [], waiting = [0]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
// Read from left to right, and how many levels there are
const readTree = (cells) => {
  const kids = kidsOf(cells), depth = cells.map(() => 1), open = [], values = []
  let node = cells.length ? 0 : null
  while (node !== null || open.length) {
    while (node !== null) { open.push(node); for (const k of kids[node]) if (k !== null) depth[k] = depth[node] + 1; node = kids[node][0] }
    const i = open.pop()
    values.push(cells[i])
    node = kids[i][1]
  }
  return { values, depth: depth.reduce((a, b) => Math.max(a, b), 0) }
}
const lowestDepth = (n) => (n ? Math.floor(Math.log2(n)) + 1 : 0)
const numbers = (n) => (n === 1 ? 'one number' : `${n} numbers`)

export default {
  rank: 116,
  title: 'Balanced search tree from a sorted list',
  known: ['sorted array to BST'],
  also: ['convert a sorted array to a binary search tree', 'height-balanced BST'],
  level: 'easy',
  tags: ['tree', 'recursion', 'divide and conquer'],
  topics: ['balanced-trees', 'bst', 'divide-conquer'],
  about: 'Turn a sorted list into a search tree with as few levels as possible, so that every search in it is short.',

  task: [
    'You get different numbers `nums` in rising order. Put all of them into a search tree: at every node the smaller values hang on the left, the larger ones on the right.',
    'The tree must have as few levels as possible. One level holds one node, two levels hold up to 3, three levels up to 7. Return the root. Often several trees are right, and each of them is accepted. An empty list gives an empty tree. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'buildTree',
    takes: { nums: { type: 'int[]', label: 'Rising numbers', min: -1000000000, max: 1000000000, least: 0, upTo: 40000, most: 10 } },
    gives: 'tree',
    valid({ nums }) {
      const i = nums.findIndex((x, j) => j > 0 && x <= nums[j - 1])
      return i > 0 ? `Rising numbers: ${nums[i]} comes after ${nums[i - 1]}, but it has to be larger.` : undefined
    },
  },
  same: (got, want, { nums }) => {
    const { values, depth } = readTree(got ?? [])
    return values.length === nums.length && values.every((x, i) => x === nums[i]) && depth === lowestDepth(nums.length)
  },
  examples: [
    { in: { nums: [2, 5, 9, 14, 20, 27] }, out: [9, 2, 20, null, 5, 14, 27], why: 'Six numbers need three levels. 14 as the root would be just as good, with 2, 5 and 9 on its left.' },
    { in: { nums: [12, 25, 31] }, out: [25, 12, 31], why: 'Three numbers fit into two levels only in this way. With 12 on top there would be three levels.' },
    { in: { nums: [4] }, out: [4], why: 'A single number is the root.' },
  ],
  limits: [
    { is: '0 to 40,000 numbers', so: 'In the best tree a search needs at most 16 steps. In a chain it could need 40,000.' },
    { is: 'All numbers are different and between -1,000,000,000 and 1,000,000,000', met: ({ nums }) => nums.includes(-1000000000) && nums.includes(1000000000) },
  ],
  hints: [
    'Which number has to be the root, so that both sides get about the same amount?',
    'When the root is chosen, you know which numbers go to the left and which to the right. What is left to do there?',
    'It is the same task again with half the numbers. When does it end?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, tree: { type: 'tree', label: 'tree' } },
    *steps({ nums }) {
      const draw = (say, tree, tone = {}, row = {}) => ({ say, nums: { cells: nums, tone: row }, tree: { cells: tree, tone } })
      const place = (tree, list) => list.map((x) => tree.indexOf(x))
      const chain = [2, null, 5, null, 9, null, 14, null, 20, null, 27], other = [14, 5, 20, 2, 9, null, 27], good = [9, 2, 20, null, 5, 14, 27]
      yield draw('You get numbers in rising order, and they have to become a search tree.', [])
      yield draw('This is a search tree: larger values hang on the right. But it has six levels.', chain, { bad: place(chain, nums) })
      yield draw('Three levels hold up to 7 nodes, so three are enough for six numbers. This tree is right.', good, { good: place(good, nums) })
      yield draw('Another right one, with 14 on top. The levels count, not which number is the root.', other, { good: place(other, nums) })
    },
  },
  cases: [
    { name: 'No numbers', in: { nums: [] } },
    { name: 'Two numbers', in: { nums: [1, 2] } },
    { name: 'Four numbers', in: { nums: [-7, -3, 0, 8] } },
    { name: 'Seven numbers, one tree is right', in: { nums: [1, 2, 3, 4, 5, 6, 7] } },
    { name: 'Eight numbers, one more level', in: { nums: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { name: 'Large gaps', in: { nums: [-1000000000, -5, 1, 1000, 1000000000] } },
  ],
  large: [1000, 40000],
  random(r, n = r.int(0, 10)) {
    let x = r.int(-20, 5)
    return { nums: r.list(n, () => { x += r.int(1, 9); return x }) }
  },
  worst: (n) => ({ nums: range(0, n) }),

  approaches: [
    {
      id: 'copies-of-halves',
      name: 'Cut out both halves as new lists',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Building one level copies nearly all numbers once, and there are about log₂ n levels. The copies are the only thing that costs more than n steps.',
      idea: [
        'Take the number in the middle as the root. Copy what stands before it into one list and what stands behind it into another.',
        'Build a tree from each of the two lists in the same way and hang them on the left and on the right. An empty list gives no node.',
      ],
      right: 'Everything before the middle is smaller and everything behind it is larger, so the order fits at the root, and for the same reason at every node below. The two halves differ by at most one number. So a part with n numbers leaves at most n/2 for each side, and that is why no level more than necessary is needed.',
      use: 'Short and easy to read. For lists of normal size the copies do not matter.',
      views: { part: { type: 'row', label: 'the list of this call' }, tree: { type: 'tree', label: 'tree' } },
      *steps({ nums }) {
        const cells = [], kids = []
        let copied = 0
        function* build(part, from, side) {
          const where = from === undefined ? '' : ` ${side ? 'right' : 'left'} of ${cells[from]}`
          if (!part.length) {
            yield { at: 'empty', say: from === undefined ? 'The list is empty, so there is no node at all.' : `Nothing is left for the place${where}. It stays empty.`, vars: { copied }, part: { cells: part }, tree: { cells, kids, tone: from === undefined ? {} : { pair: [from] } } }
            return
          }
          const middle = Math.floor(part.length / 2) - (part.length % 2 ? 0 : 1), i = cells.length
          cells.push(part[middle]); kids.push([null, null])
          if (from !== undefined) kids[from][side] = i
          yield { at: 'top', say: `${part.length === 1 ? `Only ${part[middle]} is in this list` : `Of ${numbers(part.length)}, ${part[middle]} is in the middle`}. ${from === undefined ? 'It becomes the root.' : `Hang it${where}.`}`, vars: { copied }, part: { cells: part, at: { middle }, tone: { good: [middle] } }, tree: { cells, kids, tone: { now: [i], pair: from === undefined ? [] : [from] } } }
          copied += part.length - 1
          if (part.length > 1) yield { at: 'copy', say: `Copy ${middle ? `${part.slice(0, middle).join(', ')} for the left side` : 'nothing for the left side'} and ${part.slice(middle + 1).join(', ')} for the right side.`, vars: { copied }, part: { cells: part, at: { middle }, tone: { pair: range(0, middle), kept: range(middle + 1, part.length) } }, tree: { cells, kids, tone: { now: [i] } } }
          yield* build(part.slice(0, middle), i, 0)
          yield* build(part.slice(middle + 1), i, 1)
        }
        yield* build(nums)
        if (nums.length) yield { at: 'done', say: `All ${numbers(nums.length).replace('one number', 'numbers')} hang in the tree. ${copied === 1 ? 'One number was' : `${copied} numbers were`} copied on the way.`, vars: { copied }, part: { cells: nums }, tree: { cells, kids, tone: { good: range(0, cells.length) } } }
        return cells.length ? levels(cells, kids) : []
      },
      code: {
        python: `
def build_tree(nums):
    if not nums:
        return None                                     #@ empty
    middle = (len(nums) - 1) // 2                       #@ top
    root = TreeNode(nums[middle])                       #@ top
    root.left = build_tree(nums[:middle])               #@ copy
    root.right = build_tree(nums[middle + 1:])          #@ copy
    return root                                         #@ done
`,
        js: `
function buildTree(nums) {
  if (nums.length === 0) return null;                   //@ empty
  const middle = (nums.length - 1) >> 1;                //@ top
  const root = new TreeNode(nums[middle]);              //@ top
  root.left = buildTree(nums.slice(0, middle));         //@ copy
  root.right = buildTree(nums.slice(middle + 1));       //@ copy
  return root;                                          //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static TreeNode buildTree(int[] nums) {
    if (nums.length == 0) return null;                      //@ empty
    int middle = (nums.length - 1) / 2;                     //@ top
    TreeNode root = new TreeNode(nums[middle]);             //@ top
    root.left = buildTree(Arrays.copyOfRange(nums, 0, middle));                  //@ copy
    root.right = buildTree(Arrays.copyOfRange(nums, middle + 1, nums.length));   //@ copy
    return root;                                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* buildTree(const vector<int>& nums) {
  if (nums.empty()) return nullptr;                         //@ empty
  int middle = (nums.size() - 1) / 2;                       //@ top
  TreeNode* root = new TreeNode(nums[middle]);              //@ top
  root->left = buildTree({nums.begin(), nums.begin() + middle});       //@ copy
  root->right = buildTree({nums.begin() + middle + 1, nums.end()});    //@ copy
  return root;                                              //@ done
}
`,
      },
    },
    {
      id: 'count-and-read-in-order',
      name: 'Count the places, read the numbers in order',
      time: 'O(n)', space: 'O(log n)',
      cost: 'Every number is read once, and every node is made once. At most one open call per level waits. Besides the tree nothing is stored.',
      idea: [
        'The shape of the tree only depends on how many numbers there are. So give a call nothing but the number of nodes that its part must have.',
        'Build the left side first. After that, the next number that was not used yet belongs on top, because all smaller ones are placed. Then build the right side with the rest.',
      ],
      right: 'The nodes get their numbers in the order left side, top, right side. In a search tree that is just the rising order, and the list is in rising order. So each node gets the number that belongs there. The counts on both sides differ by at most one, which keeps the tree low.',
      use: 'When you cannot jump to the middle: the numbers come from a linked list, from a file or one at a time from somewhere else. Only how many there are has to be known from the start.',
      views: { nums: { type: 'row', label: 'nums, read from left to right' }, tree: { type: 'tree', label: 'tree, empty nodes wait for their number' } },
      *steps({ nums }) {
        const cells = [], kids = []
        let next = 0
        const draw = (at, say, count, tone) => ({ at, say, vars: { count, next }, nums: { cells: nums, at: next < nums.length ? { next } : {}, tone: { gone: range(0, next) } }, tree: { cells, kids, tone } })
        function* build(count, from, side) {
          if (!count) {
            if (from === undefined) yield draw('empty', 'There are no numbers, so there is no node.', count, {})
            return
          }
          const i = cells.length, left = Math.floor((count - 1) / 2), right = count - 1 - left
          cells.push(''); kids.push([null, null])
          if (from !== undefined) kids[from][side] = i
          yield draw([...(side ? ['right'] : []), 'left', ...(left ? [] : ['empty'])], `A part for ${numbers(count)}: ${count === 1 ? 'just the node itself, no left side.' : `${left || 'none'} on the left, 1 on top, ${right} on the right. ${left ? 'The left side comes first.' : 'So the top is next.'}`}`, count, { now: [i] })
          yield* build(left, i, 0)
          cells[i] = nums[next++]
          yield draw('top', `${left ? 'The left side is complete. ' : ''}The next number is ${cells[i]}, it belongs here.`, count, { good: [i] })
          yield* build(right, i, 1)
        }
        yield* build(nums.length)
        if (nums.length) yield draw('done', 'Every node has its number, and the list is read to the end.', nums.length, { good: range(0, cells.length) })
        return cells.length ? levels(cells, kids) : []
      },
      code: {
        python: `
def build_tree(nums):
    unread = iter(nums)

    def build(count):
        if count == 0:
            return None                                 #@ empty
        left = build((count - 1) // 2)                  #@ left
        node = TreeNode(next(unread))                   #@ top
        node.left = left
        node.right = build(count // 2)                  #@ right
        return node

    return build(len(nums))                             #@ done
`,
        js: `
function buildTree(nums) {
  let next = 0;

  function build(count) {
    if (count === 0) return null;                       //@ empty
    const left = build((count - 1) >> 1);               //@ left
    const node = new TreeNode(nums[next++]);            //@ top
    node.left = left;
    node.right = build(count >> 1);                     //@ right
    return node;
  }

  return build(nums.length);                            //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode buildTree(int[] nums) {
    return build(nums.length, Arrays.stream(nums).iterator());   //@ done
  }

  static TreeNode build(int count, Iterator<Integer> unread) {
    if (count == 0) return null;                            //@ empty
    TreeNode left = build((count - 1) / 2, unread);         //@ left
    TreeNode node = new TreeNode(unread.next());            //@ top
    node.left = left;
    node.right = build(count / 2, unread);                  //@ right
    return node;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* build(int count, const vector<int>& nums, int& next) {
  if (count == 0) return nullptr;                           //@ empty
  TreeNode* left = build((count - 1) / 2, nums, next);      //@ left
  TreeNode* node = new TreeNode(nums[next++]);              //@ top
  node->left = left;
  node->right = build(count / 2, nums, next);               //@ right
  return node;
}

TreeNode* buildTree(const vector<int>& nums) {
  int next = 0;
  return build(nums.size(), nums, next);                    //@ done
}
`,
      },
    },
    {
      id: 'two-places',
      name: 'Pass on two places instead of a list',
      time: 'O(n)', space: 'O(log n)',
      cost: 'One call per number and one per empty place, each with a few steps. At most one open call per level waits, that is 16 for 40,000 numbers.',
      idea: [
        'A part of the list is described by two places, `lo` and `hi`. Nothing has to be copied, everybody looks into the same list.',
        'Take the number in the middle between them as the top node. The left side gets the places from `lo` to just before the middle, the right side those from just behind it to `hi`. If `lo` is larger than `hi`, nothing is left and the place stays empty.',
      ],
      right: 'Each call returns a search tree of exactly the numbers from `lo` to `hi`: the middle goes on top, and the two smaller calls do the rest on the proper sides. Every step halves the part. After as many halvings as the lowest tree has levels, nothing remains.',
      use: 'The usual solution. The same two places also carry you through a search by halves, and the tree is the picture of all ways such a search can go.',
      views: { nums: { type: 'row', label: 'nums' }, tree: { type: 'tree', label: 'tree' } },
      *steps({ nums }) {
        const cells = [], kids = [], used = []
        const draw = (at, say, vars, tone, row, marks = {}, span = {}) => ({ at, say, vars, nums: { cells: nums, at: marks, tone: row, span }, tree: { cells, kids, tone } })
        function* build(lo, hi, from, side) {
          const where = from === undefined ? '' : `${side ? 'right' : 'left'} of ${cells[from]}`
          if (lo > hi) {
            yield draw(from === undefined ? 'empty' : [side ? 'right' : 'left', 'empty'], from === undefined ? 'There are no numbers. The tree is empty.' : `${side ? 'Right' : 'Left'} of ${cells[from]}: lo is ${lo} and hi is ${hi}, so no number is left. The place stays empty.`, { lo, hi }, from === undefined ? {} : { pair: [from] }, { kept: used })
            return
          }
          const middle = Math.floor((lo + hi) / 2), i = cells.length
          cells.push(nums[middle]); kids.push([null, null])
          if (from !== undefined) kids[from][side] = i
          yield draw(from === undefined ? 'top' : [side ? 'right' : 'left', 'top'], `${from === undefined ? 'All numbers' : `For the side ${where}`}: ${lo === hi ? `only place ${lo} is left. ${nums[lo]} goes there.` : `places ${lo} to ${hi}. The middle one is place ${middle}, so ${nums[middle]} ${from === undefined ? 'is the root' : 'goes on top'}.`}`, { lo, hi, middle }, { now: [i], pair: from === undefined ? [] : [from] }, { kept: used, now: [middle] }, { middle }, { part: [lo, hi] })
          used.push(middle)
          yield* build(lo, middle - 1, i, 0)
          yield* build(middle + 1, hi, i, 1)
        }
        yield* build(0, nums.length - 1)
        const depth = lowestDepth(nums.length)
        if (nums.length) yield draw('done', `Every number is a node now. The tree has ${depth === 1 ? 'one level' : `${depth} levels`}, fewer are not possible.`, {}, { good: range(0, cells.length) }, { kept: used })
        return cells.length ? levels(cells, kids) : []
      },
      code: {
        python: `
def build_tree(nums):
    def build(lo, hi):
        if lo > hi:
            return None                                 #@ empty
        middle = (lo + hi) // 2                         #@ top
        node = TreeNode(nums[middle])                   #@ top
        node.left = build(lo, middle - 1)               #@ left
        node.right = build(middle + 1, hi)              #@ right
        return node

    return build(0, len(nums) - 1)                      #@ done
`,
        js: `
function buildTree(nums) {
  function build(lo, hi) {
    if (lo > hi) return null;                           //@ empty
    const middle = (lo + hi) >> 1;                      //@ top
    const node = new TreeNode(nums[middle]);            //@ top
    node.left = build(lo, middle - 1);                  //@ left
    node.right = build(middle + 1, hi);                 //@ right
    return node;
  }

  return build(0, nums.length - 1);                     //@ done
}
`,
        java: `
class Solution {
  static TreeNode buildTree(int[] nums) {
    return build(nums, 0, nums.length - 1);                 //@ done
  }

  static TreeNode build(int[] nums, int lo, int hi) {
    if (lo > hi) return null;                               //@ empty
    int middle = (lo + hi) / 2;                             //@ top
    TreeNode node = new TreeNode(nums[middle]);             //@ top
    node.left = build(nums, lo, middle - 1);                //@ left
    node.right = build(nums, middle + 1, hi);               //@ right
    return node;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* build(const vector<int>& nums, int lo, int hi) {
  if (lo > hi) return nullptr;                              //@ empty
  int middle = (lo + hi) / 2;                               //@ top
  TreeNode* node = new TreeNode(nums[middle]);              //@ top
  node->left = build(nums, lo, middle - 1);                 //@ left
  node->right = build(nums, middle + 1, hi);                //@ right
  return node;
}

TreeNode* buildTree(const vector<int>& nums) {
  return build(nums, 0, nums.size() - 1);                   //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hangs each number to the right of the one before',
      js: `
function buildTree(nums) {
  let root = null;
  for (let i = nums.length - 1; i >= 0; i--) { const node = new TreeNode(nums[i]); node.right = root; root = node; }
  return root;
}
`,
    },
    {
      name: 'Loses the parts with a single number',
      js: `
function buildTree(nums) {
  const build = (lo, hi) => {
    if (lo >= hi) return null;
    const middle = (lo + hi) >> 1, node = new TreeNode(nums[middle]);
    node.left = build(lo, middle - 1);
    node.right = build(middle + 1, hi);
    return node;
  };
  return build(0, nums.length - 1);
}
`,
    },
    {
      name: 'Fills the tree level by level in the order of the list',
      js: `
function buildTree(nums) {
  const build = (i) => {
    if (i >= nums.length) return null;
    const node = new TreeNode(nums[i]);
    node.left = build(2 * i + 1);
    node.right = build(2 * i + 2);
    return node;
  };
  return build(0);
}
`,
    },
    {
      name: 'Keeps the middle number in the left part as well',
      js: `
function buildTree(nums) {
  const build = (lo, hi) => {
    if (lo > hi) return null;
    const middle = (lo + hi) >> 1, node = new TreeNode(nums[middle]);
    if (lo === hi) return node;
    node.left = build(lo, middle);
    node.right = build(middle + 1, hi);
    return node;
  };
  return build(0, nums.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Inserting the numbers one after the other', text: 'In rising order each new number goes to the far right. The order is correct, but the tree is a chain and a search is as slow as in a list.', wrong: 'Hangs each number to the right of the one before', shows: { nums: [1, 2, 3] } },
    { title: 'Stopping one number too early', text: 'If both places are the same, there is still one number to place. The part is only empty when the first place lies behind the last one.', wrong: 'Loses the parts with a single number', shows: { nums: [8] } },
    { title: 'Building the shape of a heap', text: 'Filling level after level makes the tree low, but the root would be the smallest number and its left child a larger one. A heap has another order than a search tree.', wrong: 'Fills the tree level by level in the order of the list', shows: { nums: [1, 2] } },
    { title: 'Using the middle twice', text: 'The middle number is the top node, so neither side may contain it. The left part ends just before it.', wrong: 'Keeps the middle number in the left part as well', shows: { nums: [1, 2] } },
  ],
  questions: [
    { q: 'With an even count there are two middles. Which one is right?', a: 'Both. The sides then differ by one number, and that does not cost a level. The task accepts every search tree with the fewest levels. Take the same one each time, and your code stays simple.' },
    { q: 'What if the list is not sorted?', a: 'Sort it first, that takes O(n log n). It cannot be avoided: reading a search tree from left to right gives the sorted order in n steps, so building one must be at least as much work as sorting.' },
    { q: 'And if numbers are added later?', a: 'Then the tree may become crooked again. Either you build it anew from time to time, or you take a tree that sets itself right after each insertion by turning a few nodes.' },
    { q: 'Is the list itself not good enough for searching?', a: 'For searching only, yes: halving the sorted list visits the same numbers as the walk down this tree. The tree is worth it when numbers come and go, because in a list all later ones would have to move.' },
  ],
  related: ['is-it-a-search-tree', 'search-in-a-search-tree', 'insert-into-a-balanced-tree'],
}
