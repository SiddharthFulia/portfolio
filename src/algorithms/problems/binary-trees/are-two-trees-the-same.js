// The left and right child of each place in the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const trim = (cells) => { while (cells.at(-1) === null) cells.pop(); return cells }
// The last leaf moves to the other side of its parent, if that side is free.
const moveLast = (cells) => {
  const rest = [...cells], leaf = rest.pop(), left = rest.length % 2 === 1
  if (!rest.length) return [leaf]
  if (left) return [...rest, null, leaf]
  if (rest.at(-1) === null) rest.pop()
  return [...rest, leaf]
}
// A branch to the left with n levels
const branch = (n, last) => Array.from({ length: 2 * n - 2 }, (_, i) => (i && i % 2 === 0 ? null : i === 2 * n - 3 ? last : i % 50))
// A branch of up to 484 levels, and below its end the rest in full levels: 500 levels with 100,000 nodes
function deep(n) {
  const long = Math.min(n, 484), cells = [0]
  for (let i = 1; i < long; i++) cells.push(i, null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push(i % 1000)
  return cells
}
const levelsOf = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
const count = (n) => (n === 1 ? 'one pair' : `${n} pairs`)

export default {
  rank: 266,
  title: 'Is the copy of a tree right',
  known: ['structural equality'],
  also: ['same tree', 'are two binary trees identical', 'compare two binary trees'],
  level: 'easy',
  tags: ['tree', 'recursion', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Two binary trees, one drawn after the other. Do they have the same shape and the same value in every place?',

  task: [
    'Somebody has copied a binary tree by hand. You get the root of the `original` and the root of the `copy`, and you are to say whether the copy is right.',
    'Return true if both trees have their nodes in exactly the same places, with the same value in each place. Otherwise return false. A node on the wrong side of its parent is a mistake as well. An empty tree is a right copy of an empty tree. The examples list each tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'isRightCopy',
    takes: {
      original: { type: 'tree', label: 'Original, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 9 },
      copy: { type: 'tree', label: 'Copy, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 9 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { original: [8, 3, 12, null, 5, null, 14], copy: [8, 3, 12, null, 5, 14] }, out: false, why: 'The copy has all five values. But the 14 hangs on the left of the 12, and in the original it hangs on the right.' },
    { in: { original: [8, 3, 12, null, 5], copy: [8, 3, 12, null, 5] }, out: true, why: 'Four nodes, and each has the same value and the same place in both trees.' },
    { in: { original: [4, 2, 6], copy: [4, 2] }, out: false, why: 'The 6 was forgotten. Everything that is there is right, but something is missing.' },
    { in: { original: [], copy: [] }, out: true, why: 'Nothing was to be copied, and nothing is there.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes in each tree', so: 'Every node has to be looked at once if the copy is right. More than once is not needed.' },
    { is: 'At most 500 levels', so: 'A function that calls itself once per level has 500 calls open. Python stops at 1,000.', met: ({ original }) => levelsOf(original) === 500 },
    { is: 'Each value between -1,000 and 1,000', so: 'Values may occur more than once, so a value alone does not tell where a node belongs.' },
  ],
  hints: [
    'If the two trees are not the same, there is one place where they differ first. In which ways can a single place differ?',
    'You stand at the root of both trees, and the two values are equal. What must be true of the two left parts, and of the two right parts?',
    'Take two steps at a time, one in each tree. What do you answer if there is a node in one tree and nothing in the other? And if there is nothing in both?',
  ],
  asks: {
    views: { original: { type: 'tree', label: 'original' }, copy: { type: 'tree', label: 'copy' } },
    *steps({ original, copy }) {
      const draw = (say, a = {}, b = {}) => ({ say, original: { cells: original, tone: a }, copy: { cells: copy, tone: b } })
      yield draw('Somebody has copied the upper tree by hand. Is the lower one the same tree?')
      yield draw('Each place counts by itself. The root is the same: a node in both, with 8 in both.', { good: [0] }, { good: [0] })
      yield draw('The 5 hangs on the right of the 3 in both trees. Same place, same value.', { good: [0, 1, 4] }, { good: [0, 1, 4] })
      yield draw('The 14 is in both trees too, but on the right of the 12 above and on the left of it below.', { good: [0, 1, 4, 2], bad: [6] }, { good: [0, 1, 4, 2], bad: [5] })
      yield draw('So it does not help that both hold the same values. One node in the wrong place, and the answer is false.', { bad: [6] }, { bad: [5] })
    },
  },
  hidden: [
    { name: 'A copy of nothing', in: { original: [], copy: [1] }, breaks: 'Code that stops with true as soon as one of the two trees has nothing.', catches: ['Stops with true as soon as one of the two trees has nothing'] },
    { name: 'Nothing was copied', in: { original: [1], copy: [] }, breaks: 'Code that stops with true as soon as one of the two trees has nothing.', catches: ['Stops with true as soon as one of the two trees has nothing'] },
    { name: 'A smaller value in the root', in: { original: [9, 1, 2], copy: [7, 1, 2] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Another value far down', in: { original: [1, 2, 3, 4, null, null, 5, 6], copy: [1, 2, 3, 4, null, null, 5, 7] }, breaks: 'Code that is content when one of the two sides agrees.', catches: ['Is content when one of the two sides agrees'] },
    { name: 'Left and right swapped', in: { original: [1, 2, 3], copy: [1, 3, 2] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The same from left to right', in: { original: [2, 1], copy: [1, null, 2] }, breaks: 'Code that compares the values from left to right only.', catches: ['Compares the values from left to right only'] },
    { name: 'Equal values, other shape', in: { original: [5, 5, 5, 5], copy: [5, 5, 5, null, 5] }, breaks: 'Code that leaves out the empty places when writing the trees down.', catches: ['Leaves out the empty places when writing the trees down', 'Stops with true as soon as one of the two trees has nothing', 'Compares the values from left to right only', 'Is content when one of the two sides agrees'] },
    { name: 'Smallest and largest value', in: { original: [0, -1000, 1000], copy: [0, -1000, 1000] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The middle value on top or not', in: { original: [2, 1, 3], copy: [1, null, 2, null, 3] }, breaks: 'Code that compares the values from left to right only.', catches: ['Compares the values from left to right only'] },
    { name: '80 levels, only the lowest one wrong', in: { original: branch(80, 3), copy: branch(80, 4) }, breaks: 'Code that is content when one of the two sides agrees.', catches: ['Is content when one of the two sides agrees'] },
    { name: 'The same value on the other side', in: { original: [5, 1], copy: [5, null, 1] }, breaks: 'Code that leaves out the empty places when writing the trees down, or that stops with true as soon as one of the two trees has nothing.', catches: ['Leaves out the empty places when writing the trees down', 'Stops with true as soon as one of the two trees has nothing'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that is content when one of the two sides agrees.', catches: ['Is content when one of the two sides agrees'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n = r.int(0, 9)) {
    const original = r.tree(n, 1, 6), copy = [...original], kind = r.int(1, 10)
    if (kind <= 5 || !n) return { original, copy }
    if (kind === 6) return { original, copy: r.tree(n, 1, 6) }
    if (kind === 7) return { original, copy: moveLast(copy) }
    if (kind === 8) { copy.pop(); return { original, copy: trim(copy) } }
    const places = copy.map((_, i) => i).filter((i) => copy[i] !== null)
    copy[r.pick(places)] = r.int(1, 6)
    return { original, copy }
  },
  worst: (n) => ({ original: deep(n), copy: deep(n) }),

  approaches: [
    {
      id: 'write-both-down',
      name: 'Write both trees down and compare the lists',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each tree is walked through once, and a list has one entry for each node and for each empty place, 2n + 1 together. Then the lists are compared once.',
      idea: [
        'Two lists are easier to compare than two trees. So turn each tree into a list: write down a node, then everything on its left, then everything on its right.',
        'Where nothing hangs, write a sign for it, here `-`. Then compare the two lists place by place.',
      ],
      right: 'The list with the signs tells how to draw the tree again: after each value come its left side and its right side, and a `-` says that a side ends here. So only one tree fits a list. Equal lists mean equal trees, and different lists mean that the trees differ. Without the signs this would not hold, since many trees have the same values in the same order.',
      use: 'When the list is of use later as well, for example to store a tree or to look up among many trees whether one was there before.',
      views: { tree: { type: 'tree', label: 'the tree that is being written down' }, first: { type: 'row', label: 'list of the original, - means nothing here' }, second: { type: 'row', label: 'list of the copy' } },
      *steps({ original, copy }) {
        const lists = [[], []]
        for (const [n, cells] of [original, copy].entries()) {
          const kids = kidsOf(cells), out = lists[n], done = []
          const draw = (at, say, now, fresh) => ({ at, say, tree: { cells, tone: { kept: done, now: now === null ? [] : [now] } }, first: { cells: lists[0], tone: { good: n ? [] : fresh } }, second: { cells: lists[1], tone: { good: n ? fresh : [] } } })
          const who = n ? 'copy' : 'original'
          if (!cells.length) { out.push('-'); yield draw('gap', `The ${who} is empty. Its list is a single sign for “nothing here”.`, null, [0]); continue }
          function* write(i, from) {
            const at = out.length
            out.push(cells[i])
            const [l, r] = kids[i]
            if (l === null && r === null) {
              out.push('-', '-')
              yield draw(['value', 'gap'], `${cells[i]} has nothing below it. Write ${cells[i]} and then two signs, one for each empty side.`, i, [at, at + 1, at + 2])
              done.push(i)
              return
            }
            if (l === null) out.push('-')
            yield draw(l === null ? ['value', 'gap'] : ['value', 'left'], `${from === undefined ? `To compare two lists instead of two trees, write down the ${who}. Start with ${cells[i]}` : `Write down ${cells[i]}`}. ${l === null ? 'On its left is nothing, that gets a sign.' : 'Its left side comes next.'}`, i, l === null ? [at, at + 1] : [at])
            done.push(i)
            if (l !== null) yield* write(l, i)
            if (r === null) { out.push('-'); yield draw('gap', `The left side of ${cells[i]} is written down. On its right is nothing, so put a sign.`, i, [out.length - 1]) } else yield* write(r, i)
          }
          yield* write(0)
        }
        const [first, second] = lists, most = Math.max(first.length, second.length)
        let place = 0
        while (place < most && first[place] === second[place]) place++
        const range = Array.from({ length: place }, (_, i) => i), same = place === most
        const show = (at, say, bad) => ({ at, say, vars: same ? {} : { place }, first: { cells: first, tone: { good: range, bad: bad.filter((i) => i < first.length) } }, second: { cells: second, tone: { good: range, bad: bad.filter((i) => i < second.length) } } })
        const said = (x) => (x === '-' ? 'nothing' : x)
        if (same) yield show('compare', `Both lists agree in ${place === 1 ? 'their only place' : `all ${place} places`}, and a list with signs belongs to one tree only. The answer is true.`, [])
        else {
          if (place) yield show('compare', `Now compare place by place. The first ${place === 1 ? 'place agrees' : `${place} places agree`}.`, [])
          yield show('compare', `At place ${place} the original has ${said(first[place])} and the copy has ${said(second[place])}. The trees differ there, so the answer is false.`, [place])
        }
        return same
      },
      code: {
        python: `
def is_right_copy(original, copy):
    first, second = [], []
    write(original, first)
    write(copy, second)
    return first == second          #@ compare


def write(node, out):
    if not node:
        out.append("-")             #@ gap
        return
    out.append(str(node.value))     #@ value
    write(node.left, out)           #@ left
    write(node.right, out)
`,
        js: `
function isRightCopy(original, copy) {
  const first = [], second = [];
  write(original, first);
  write(copy, second);
  return first.join(' ') === second.join(' ');   //@ compare
}

function write(node, out) {
  if (!node) {
    out.push('-');                               //@ gap
    return;
  }
  out.push(node.value);                          //@ value
  write(node.left, out);                         //@ left
  write(node.right, out);
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isRightCopy(TreeNode original, TreeNode copy) {
    List<String> first = new ArrayList<>(), second = new ArrayList<>();
    write(original, first);
    write(copy, second);
    return first.equals(second);             //@ compare
  }

  static void write(TreeNode node, List<String> out) {
    if (node == null) {
      out.add("-");                          //@ gap
      return;
    }
    out.add(String.valueOf(node.value));     //@ value
    write(node.left, out);                   //@ left
    write(node.right, out);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

void write(TreeNode* node, vector<string>& out) {
  if (!node) {
    out.push_back("-");                      //@ gap
    return;
  }
  out.push_back(to_string(node->value));     //@ value
  write(node->left, out);                    //@ left
  write(node->right, out);
}

bool isRightCopy(TreeNode* original, TreeNode* copy) {
  vector<string> first, second;
  write(original, first);
  write(copy, second);
  return first == second;                    //@ compare
}
`,
      },
    },
    {
      id: 'walk-both-at-once',
      name: 'Walk through both trees at the same time',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each pair of places is compared once. h is the number of levels: that many calls are open at most. Where the trees differ early, most nodes are never looked at.',
      idea: [
        'Put one finger on the root of each tree. If both show the same value, move both fingers to the left and compare everything there. Then do the same on the right.',
        'A finger may point at an empty place. Two empty places fit together. An empty place and a node do not.',
        'The first pair that does not fit ends the walk: the answer is false.',
      ],
      right: 'Two trees are the same exactly when their roots agree, their left parts are the same and their right parts are the same. The two parts are smaller trees, and the same sentence holds for them, down to the empty places. Both fingers always make the same move, so they always stand on the same place of their trees. No place is left out, so no difference can hide.',
      use: 'The usual way. The same double walk also tells whether a tree is its own mirror image: one finger goes left while the other goes right.',
      views: { original: { type: 'tree', label: 'original' }, copy: { type: 'tree', label: 'copy' } },
      *steps({ original, copy }) {
        const kids = [kidsOf(original), kidsOf(copy)], same = [[], []]
        let pairs = 0
        const list = (i) => (i === null || i === undefined ? [] : [i])
        let clash = null
        // At the end the places that differ stay marked, and what was never compared is left out
        const tones = (cells, side, i, tone) => (clash && i === null ? { gone: cells.flatMap((x, j) => (x === null || same[side].includes(j) ? [] : [j])), good: same[side], bad: list(clash[side]) } : { good: same[side], [tone]: list(i) })
        const draw = (at, say, a, b, tone) => { if (tone === 'bad') clash = [a, b]; return { at, say, original: { cells: original, tone: tones(original, 0, a, tone) }, copy: { cells: copy, tone: tones(copy, 1, b, tone) } } }
        function* compare(a, b, up, side) {
          const where = up === undefined ? '' : `On the ${side ? 'right' : 'left'} of ${original[up[0]]}`
          if (a === null || b === null) {
            const has = (i, cells) => (i === null ? 'nothing' : cells[i])
            if (up === undefined) yield draw('empty', a === b ? 'Both trees are empty. Nothing and nothing is the same.' : `One tree is empty and the other one has a node. They are not the same.`, a, b, 'bad')
            else if (a !== b) yield draw('empty', `${where} the original has ${has(a, original)}, the copy has ${has(b, copy)}. Here is a difference.`, a ?? up[0], b ?? up[1], 'bad')
            return a === b
          }
          const [x, y] = [original[a], copy[b]], fits = x === y
          const begin = up === undefined ? 'Is there a place where the trees differ? Put a finger on both roots' : `${where} stand`
          yield draw(fits ? 'value' : ['value', 'unlike'], `${begin}${up === undefined ? ':' : ''} ${x} and ${y}. ${fits ? 'They are equal.' : 'The place is the same, the values are not.'}`, a, b, fits ? 'now' : 'bad')
          if (!fits) return false
          pairs++
          same[0].push(a); same[1].push(b)
          const [l, r] = kids[0][a], [m, s] = kids[1][b]
          if (l === null && r === null && m === null && s === null) {
            yield draw('empty', `Below ${x} there is nothing in either tree. Two empty places fit together, so this part is the same.`, a, b, 'now')
            return true
          }
          if (l === null && m === null) yield draw('empty', `On the left of ${x} both trees have nothing. That fits too, so go on to the right.`, a, b, 'now')
          if (!(yield* compare(l, m, [a, b], 0))) return false
          if (r === null && s === null) { yield draw('empty', `The left parts of ${x} are the same, and on the right there is nothing in both.`, a, b, 'now'); return true }
          return yield* compare(r, s, [a, b], 1)
        }
        const root = (cells) => (cells.length ? 0 : null), answer = yield* compare(root(original), root(copy))
        if (answer && original.length) yield draw('right', `Every place was compared, ${count(pairs)} and all empty sides. No difference was found, so the answer is true.`, null, null, 'now')
        else if (!answer) yield draw('left', 'One difference is enough for false. Every open call hands it up, and whatever was not compared yet does not matter any more.', null, null, 'now')
        return answer
      },
      code: {
        python: `
def is_right_copy(original, copy):
    if not original or not copy:
        return not original and not copy                    #@ empty
    if original.value != copy.value:                        #@ value
        return False                                        #@ unlike
    return (is_right_copy(original.left, copy.left)         #@ left
            and is_right_copy(original.right, copy.right))  #@ right
`,
        js: `
function isRightCopy(original, copy) {
  if (!original || !copy) return !original && !copy;   //@ empty
  if (original.value !== copy.value) return false;     //@ value unlike
  return isRightCopy(original.left, copy.left)         //@ left
      && isRightCopy(original.right, copy.right);      //@ right
}
`,
        java: `
class Solution {
  static boolean isRightCopy(TreeNode original, TreeNode copy) {
    if (original == null || copy == null) {
      return original == null && copy == null;       //@ empty
    }
    if (original.value != copy.value) return false;  //@ value unlike
    return isRightCopy(original.left, copy.left)     //@ left
        && isRightCopy(original.right, copy.right);  //@ right
  }
}
`,
        cpp: `
bool isRightCopy(TreeNode* original, TreeNode* copy) {
  if (!original || !copy) return !original && !copy;   //@ empty
  if (original->value != copy->value) return false;    //@ value unlike
  return isRightCopy(original->left, copy->left)       //@ left
      && isRightCopy(original->right, copy->right);    //@ right
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the empty places when writing the trees down',
      js: `
function isRightCopy(original, copy) {
  const write = (node, out) => {
    if (!node) return out;
    out.push(node.value);
    write(node.left, out);
    return write(node.right, out);
  };
  return write(original, []).join(' ') === write(copy, []).join(' ');
}
`,
    },
    {
      name: 'Stops with true as soon as one of the two trees has nothing',
      js: `
function isRightCopy(original, copy) {
  if (!original || !copy) return true;
  return original.value === copy.value && isRightCopy(original.left, copy.left) && isRightCopy(original.right, copy.right);
}
`,
    },
    {
      name: 'Compares the values from left to right only',
      js: `
function isRightCopy(original, copy) {
  const read = (node, out) => {
    if (!node) return out;
    read(node.left, out);
    out.push(node.value);
    return read(node.right, out);
  };
  return read(original, []).join(' ') === read(copy, []).join(' ');
}
`,
    },
    {
      name: 'Is content when one of the two sides agrees',
      js: `
function isRightCopy(original, copy) {
  if (!original || !copy) return !original && !copy;
  if (original.value !== copy.value) return false;
  return isRightCopy(original.left, copy.left) || isRightCopy(original.right, copy.right);
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing down only the values', text: 'A list of values does not say who hangs where. A 2 on the left of the 1 and a 2 on the right of it both give 1, 2. Write a sign for every empty place too.', wrong: 'Leaves out the empty places when writing the trees down', shows: { original: [1, 2], copy: [1, null, 2] } },
    { title: 'Mixing up “one is empty” and “both are empty”', text: 'If only one of the two has a node, that is a difference. True is right only when both have nothing there.', wrong: 'Stops with true as soon as one of the two trees has nothing', shows: { original: [1], copy: [1, 2] } },
    { title: 'Trusting the order from left to right', text: 'Trees of different shape can read the same from left to right. With the 2 on top or with the 1 on top, both times you read 1, 2.', wrong: 'Compares the values from left to right only', shows: { original: [2, 1], copy: [1, null, 2] } },
    { title: 'Joining the two sides with “or”', text: 'Both sides have to agree. With “or”, a copy counts as right if at least one side of each node was copied well.', wrong: 'Is content when one of the two sides agrees', shows: { original: [4, 2, 6], copy: [4, 2, 7] } },
    { title: 'Reading the value before looking whether there is a node', text: 'An empty place has no value. If you ask for it first, the program breaks at the first leaf. So the question about empty places comes before the comparison.' },
  ],
  questions: [
    { q: 'Why are the signs for empty places enough to make the list unique?', a: 'Because you can read the list and draw the tree without ever having to guess. After a value you draw its left side until that is complete, and each `-` completes a side. Then you go on with the right side.' },
    { q: 'What if left and right may be swapped?', a: 'Then you compare in two ways at each node: left with left and right with right, or crosswise. The trees are the same in this looser sense if one of the two ways fits.' },
    { q: 'How do I find out whether a small tree is part of a large one?', a: 'Start the double walk at every node of the large tree. That takes up to n · m steps for n and m nodes. With the lists that hold signs, it becomes a search for one list inside another. If you join them to texts, put a space before and after every entry, or a 2 is found inside a 12.' },
    { q: 'Does it work without recursion?', a: 'Yes. Keep pairs of nodes that still have to be compared in a list. Take one pair out, compare it, and put its two left children and its two right children in as new pairs.' },
  ],
  related: ['mirror-a-binary-tree', 'depth-of-a-binary-tree', 'inorder-walk-of-a-tree'],
}
