// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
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
// The places that hang below i, i included, from left to right
const under = (kids, i) => (i === null ? [] : [...under(kids, kids[i][0]), i, ...under(kids, kids[i][1])])
// The usual list of the tree that begins at `root`
const listOf = (cells, kids, root) => {
  const out = [], waiting = [root]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
// A tree that gets smaller: only what still hangs in it can have a colour
const shown = (cells, kids, root, tone = {}) => {
  const there = new Set(under(kids, root))
  return { cells, kids, root, tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.filter((i) => there.has(i))])) }
}
const outside = (cells, first, last) => cells.map((_, i) => i).filter((i) => cells[i] !== null && (cells[i] < first || cells[i] > last))
const cut = (cells, first, last) => {
  const kids = kidsOf(cells), go = (i) => { if (i === null) return null; if (cells[i] < first) return go(kids[i][1]); if (cells[i] > last) return go(kids[i][0]); kids[i] = kids[i].map(go); return i }
  return { kids, root: go(cells.length ? 0 : null) }
}

export default {
  rank: 484,
  title: 'Cut a search tree to a range',
  also: ['trim a binary search tree', 'remove all values outside two bounds', 'prune a BST'],
  level: 'medium',
  tags: ['tree', 'recursion', 'depth-first search'],
  topics: ['bst', 'trees'],
  about: 'Take everything out of a search tree that lies outside two bounds. What stays must hang above and below each other as before.',

  task: [
    'A photographer keeps her pictures in a search tree by their running number: smaller numbers hang on the left of a node, larger ones on the right. The pictures of one journey are those from `first` to `last`, both included. All others have to go.',
    'You get the `root` of the tree. Cut the others out and return the root of what is left. A picture that hung below another one before must still hang below it if both stay, on whatever level. So there is only one right tree. It is empty if nothing stays. You may change the tree you get. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'keepRange',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: 0, max: 1000000000, least: 0, upTo: 50000, most: 11 },
      first: { type: 'int', label: 'First number that stays', min: 0, max: 1000000000 },
      last: { type: 'int', label: 'Last number that stays', min: 0, max: 1000000000 },
    },
    gives: 'tree',
    valid({ root, first, last }) {
      const odd = misplaced(root)
      if (odd !== undefined) return `Search tree: ${odd} is in the wrong place. Smaller values belong on the left, larger ones on the right.`
      return first > last ? 'The first number must not be larger than the last one.' : undefined
    },
  },
  examples: [
    { in: { root: [60, 30, 90, 10, 50, 75, null, null, null, 35, 55, null, 84, null, 41], first: 38, last: 80 }, out: [60, 50, 75, 41, 55], why: '30 goes, but 41, 50 and 55 below it stay. 35 goes as well, and 41 moves up below 50. On the right 75 takes the place of 90.' },
    { in: { root: [20, 8, null, 5, 12], first: 1, last: 6 }, out: [5], why: 'The root is too large, and so is the 8 that would move up next. Only the 5 stays and is the new root.' },
    { in: { root: [4, 2, 6], first: 7, last: 9 }, out: [], why: 'None of the pictures belongs to the journey.' },
  ],
  limits: [
    { is: '0 to 50,000 nodes', so: 'Nearly all of them may have to go. Taking each one out with a search of its own costs many steps for every single one.' },
    { is: 'At most 500 levels', so: 'A way from the root down has at most 500 nodes. The best approach goes down two such ways and leaves all the rest alone.', met: ({ root }) => height(root) === 500 },
    { is: 'Different numbers between 0 and 1,000,000,000' },
  ],
  hints: [
    'A node is smaller than `first`. Which of its two sides is lost for certain, and in which one can something be left?',
    'If only one of the two sides can be left over, something can move up into the place of the node. But is the child that moves up inside the range itself?',
    'Think of a function that cuts a branch and hands back the node that is on top of it afterwards. What does it hand back for a node that is too small, too large or right?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'pictures by their number' } },
    *steps({ root, first, last }) {
      const kids = kidsOf(root), at = (x) => root.indexOf(x), out = outside(root, first, last), all = under(kids, 0), done = cut(root, first, last), stay = all.filter((i) => !out.includes(i))
      yield { say: 'Ten pictures hang in a search tree. Only those from 38 to 80 belong to the journey.', tree: shown(root, kids, 0) }
      yield { say: 'These five are outside of the range and have to go: 10, 30 and 35 are too small, 84 and 90 too large.', tree: shown(root, kids, 0, { bad: out }) }
      yield { say: 'But 41, 50 and 55 hang below the 30, and 75 hangs below the 90. They must not get lost.', tree: shown(root, kids, 0, { bad: out, now: [at(41), at(50), at(55), at(75)] }) }
      yield { say: 'This is what is left. 41 was below 50 before, and it still is, only closer. Building a new shape does not count.', tree: shown(root, done.kids, done.root, { good: stay }) }
    },
  },
  cases: [
    { name: 'Empty tree', in: { root: [], first: 1, last: 2 } },
    { name: 'Everything stays', in: { root: [5, 3, 8, 1, 4], first: 1, last: 8 } },
    { name: 'Only one number is wanted', in: { root: [40, 20, 60, 10, 30, 50, 70], first: 30, last: 30 } },
    { name: 'The root goes, all on its right stay', in: { root: [40, 20, 60, 10, 30, 50, 70], first: 41, last: 99 } },
    { name: 'The new root goes too', in: { root: [40, 20, 80, 10, 30, 60, 90, null, null, null, null, 50, 70], first: 65, last: 75 } },
    { name: 'A gap between two numbers', in: { root: [40, 20, 60], first: 41, last: 59 } },
    { name: 'A branch that jumps from side to side', in: { root: [90, 10, null, null, 80, 20, null, null, 70, 30, null, null, 60, 40], first: 35, last: 65 } },
    { name: 'Smallest and largest number', in: { root: [500, 0, 1000000000], first: 0, last: 999999999 } },
    { name: 'Too small ones deep in the left side', in: { root: [70, 60, 80, 30, 65, null, null, 10, 40, null, null, null, 20], first: 25, last: 100 } },
    { name: 'Two too large ones, one below the other', in: { root: [20, 10, 90, null, null, 80, null, 30], first: 5, last: 50 } },
    { name: 'Only 0 may stay', in: { root: [4, 0, 6], first: 0, last: 0 } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 11)) {
    let x = r.int(0, 5)
    const sorted = r.list(n, () => { x += r.int(1, 9); return x }), [a, b] = [r.int(0, x + 2), r.int(0, x + 2)]
    return { root: treeFrom(sorted, r.int), first: Math.min(a, b), last: Math.max(a, b) }
  },
  // The largest numbers form a branch of up to 484 nodes, the rest hangs below it in 16 levels. The lower half goes.
  worst(n) {
    const long = Math.min(484, n >> 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)), first: 3 * (n >> 1), last: 3 * n }
  },

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Take out the smallest until it fits',
      time: 'O(n · h)', space: 'O(1)',
      cost: 'Up to n pictures are taken out, and each time the walk to the far left or right begins at the root again. It has up to h nodes.',
      idea: [
        'The smallest number of a search tree hangs at the far left. Go left from the root until there is nothing on the left any more.',
        'If this number is too small, it has to go. It has no left child, so its right child can move up into its place without any trouble. Then look for the smallest one again.',
        'As soon as the smallest one fits, all fit on this side. Do the same with the largest number at the far right.',
      ],
      right: 'As long as the smallest number is at least `first`, all are, so stopping there is safe. When a node is taken out, everything on its right moves up as it is. Nobody changes places with anybody, so all that stay are above and below each other as before.',
      use: 'When only a few numbers are outside, or when single ones have to be taken off the ends again and again.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, first, last }) {
        const kids = kidsOf(cells)
        let root = cells.length ? 0 : null
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, tree: shown(cells, kids, root, tone) })
        yield draw('start', root === null ? 'The tree is empty, there is nothing to cut.' : `Only the numbers from ${first} to ${last} stay. Take the others out one by one, the smallest first.`)
        for (const side of [0, 1]) {
          const [most, turn, fits] = side ? ['largest', 'right', (x) => x <= last] : ['smallest', 'left', (x) => x >= first]
          while (root !== null) {
            let above = null, node = root
            while (kids[node][side] !== null) { above = node; node = kids[node][side] }
            const x = cells[node], other = kids[node][1 - side], way = [...under(kids, root)].filter((i) => { let j = root; while (j !== null && j !== i) j = kids[j][side]; return j === i })
            if (fits(x)) { yield draw(side ? ['high', 'highFits'] : ['low', 'lowFits'], `The ${most} number is now ${x}. It fits, so no other one is too ${side ? 'large' : 'small'}.`, { good: [node], kept: way.filter((i) => i !== node) }, { node: x }); break }
            yield draw(side ? 'high' : 'low', `Go ${turn} to the end: ${x} is the ${most}, and it is too ${side ? 'large' : 'small'}.`, { bad: [node], now: way.filter((i) => i !== node) }, { node: x })
            if (above === null) root = other
            else kids[above][side] = other
            yield draw(side ? 'offHigh' : 'offLow', `Take ${x} out. ${other === null ? 'Nothing hangs below it, so its place stays empty.' : `It has no ${turn} child, so ${cells[other]} moves up into its place, with all that hangs there.`}`, other === null ? {} : { pair: under(kids, other) })
          }
        }
        yield draw('done', root === null ? 'Nothing is left. The tree is empty.' : `Both ends fit now, so everything in between does too. The root is ${cells[root]}.`, { good: under(kids, root) })
        return listOf(cells, kids, root)
      },
      code: {
        python: `
def keep_range(root, first, last):
    top = TreeNode(0)                            #@ start
    top.left = root                              #@ start
    while top.left:
        above = top
        while above.left.left:                   #@ low
            above = above.left                   #@ low
        if above.left.value >= first:            #@ lowFits
            break                                #@ lowFits
        above.left = above.left.right            #@ offLow
    top.right = top.left
    while top.right:
        above = top
        while above.right.right:                 #@ high
            above = above.right                  #@ high
        if above.right.value <= last:            #@ highFits
            break                                #@ highFits
        above.right = above.right.left           #@ offHigh
    return top.right                             #@ done
`,
        js: `
function keepRange(root, first, last) {
  const top = { value: 0, left: root, right: null };   //@ start
  while (top.left) {
    let above = top;
    while (above.left.left) above = above.left;  //@ low
    if (above.left.value >= first) break;        //@ lowFits
    above.left = above.left.right;               //@ offLow
  }
  top.right = top.left;
  while (top.right) {
    let above = top;
    while (above.right.right) above = above.right;   //@ high
    if (above.right.value <= last) break;        //@ highFits
    above.right = above.right.left;              //@ offHigh
  }
  return top.right;                              //@ done
}
`,
        java: `
class Solution {
  static TreeNode keepRange(TreeNode root, int first, int last) {
    TreeNode top = new TreeNode(0);              //@ start
    top.left = root;                             //@ start
    while (top.left != null) {
      TreeNode above = top;
      while (above.left.left != null) above = above.left;   //@ low
      if (above.left.value >= first) break;      //@ lowFits
      above.left = above.left.right;             //@ offLow
    }
    top.right = top.left;
    while (top.right != null) {
      TreeNode above = top;
      while (above.right.right != null) above = above.right;   //@ high
      if (above.right.value <= last) break;      //@ highFits
      above.right = above.right.left;            //@ offHigh
    }
    return top.right;                            //@ done
  }
}
`,
        cpp: `
TreeNode* keepRange(TreeNode* root, int first, int last) {
  TreeNode top(0);                               //@ start
  top.left = root;                               //@ start
  while (top.left) {
    TreeNode* above = &top;
    while (above->left->left) above = above->left;   //@ low
    if (above->left->value >= first) break;      //@ lowFits
    above->left = above->left->right;            //@ offLow
  }
  top.right = top.left;
  while (top.right) {
    TreeNode* above = &top;
    while (above->right->right) above = above->right;   //@ high
    if (above->right->value <= last) break;      //@ highFits
    above->right = above->right->left;           //@ offHigh
  }
  return top.right;                              //@ done
}
`,
      },
    },
    {
      id: 'one-side-takes-its-place',
      name: 'Hand back the side that can stay',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node that is reached has one call. Lost sides are dropped without a look, all the rest is visited, so it is up to n calls. At most h of them are open at once.',
      idea: [
        'Let a function cut a branch and hand back the node that is on top of it afterwards.',
        'Is the top node too small, everything on its left is smaller still. Then the answer for this branch is the answer for its right side. If the node is too large, it is the answer for the left side.',
        'If the node fits, it stays on top. Cut both of its sides in the same way, and hang on whatever comes back.',
      ],
      right: 'A node that fits stays where it is, and its sides are right if smaller branches are cut rightly. Where a node is dropped, one of its sides goes for good reason, and the cut other side takes its place. An empty branch stays empty. So it is right for every branch, from the lowest up to the whole tree.',
      use: 'As the first idea for any task in which a branch may be replaced by a part of itself. It takes only a few lines.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, first, last }) {
        const kids = kidsOf(cells), good = [], open = []
        let root = cells.length ? 0 : null
        const draw = (at, say, tone = {}) => ({ at, say, vars: open.length ? { root: cells[open.at(-1)] } : {}, tree: shown(cells, kids, root, { kept: open.filter((i) => cells[i] >= first && cells[i] <= last), good, ...tone }) })
        if (root === null) yield draw('empty', 'An empty tree stays empty.')
        const go = function* (i) {
          if (i === null) return null
          const x = cells[i], [l, r] = kids[i]
          open.push(i)
          let top = i
          if (x < first || x > last) {
            const small = x < first, [lost, rest] = small ? [l, r] : [r, l], gone = [i, ...under(kids, lost)]
            const from = rest === null ? ` On its ${small ? 'right' : 'left'} is nothing, so nothing comes back.` : ` Go on with its ${small ? 'right' : 'left'} side, ${cells[rest]}.`
            yield draw([small ? 'small' : 'large', ...(rest === null ? ['empty'] : [])], `${x} is too ${small ? 'small' : 'large'}${lost === null ? '.' : `, and all on its ${small ? 'left' : 'right'} even more so.`}${from}`, { bad: gone })
            top = yield* go(rest)
          } else {
            const leaf = l === null && r === null
            yield draw(leaf ? 'stay' : l === null ? 'right' : 'left', `${x} fits and stays. ${leaf ? 'Nothing hangs below it.' : l === null ? 'Only the right side has to be cut.' : `Now cut its left side${r === null ? '' : ', the right one after that'}.`}`, { now: [i] })
            const left = yield* go(l), right = yield* go(r), told = []
            if (left !== l) told.push(left === null ? `nothing is left of the ${cells[l]} on the left` : `${cells[left]} comes back from the left and takes the place of ${cells[l]}`)
            if (right !== r) told.push(right === null ? `nothing is left of the ${cells[r]} on the right` : `${cells[right]} comes back from the right and takes the place of ${cells[r]}`)
            kids[i] = [left, right]
            good.push(i)
            if (told.length) yield draw([...(left !== l ? ['left'] : []), ...(right !== r ? ['right'] : [])], `Back at ${x}: ${told.join(', ')}.`, { now: [i], pair: [left, right].filter((k) => k !== null) })
          }
          open.pop()
          return top
        }
        root = yield* go(root)
        yield draw(root === null ? [] : 'stay', root === null ? 'Nothing came back for the root, so the tree is empty.' : `The branch with ${cells[root]} on top is the answer. All in it lies between ${first} and ${last}.`, { good: under(kids, root) })
        return listOf(cells, kids, root)
      },
      code: {
        python: `
def keep_range(root, first, last):
    if not root:
        return None                              #@ empty
    if root.value < first:
        return keep_range(root.right, first, last)   #@ small
    if root.value > last:
        return keep_range(root.left, first, last)    #@ large
    root.left = keep_range(root.left, first, last)   #@ left
    root.right = keep_range(root.right, first, last)   #@ right
    return root                                  #@ stay
`,
        js: `
function keepRange(root, first, last) {
  if (!root) return null;                        //@ empty
  if (root.value < first) return keepRange(root.right, first, last);   //@ small
  if (root.value > last) return keepRange(root.left, first, last);     //@ large
  root.left = keepRange(root.left, first, last);     //@ left
  root.right = keepRange(root.right, first, last);   //@ right
  return root;                                   //@ stay
}
`,
        java: `
class Solution {
  static TreeNode keepRange(TreeNode root, int first, int last) {
    if (root == null) return null;               //@ empty
    if (root.value < first) return keepRange(root.right, first, last);   //@ small
    if (root.value > last) return keepRange(root.left, first, last);     //@ large
    root.left = keepRange(root.left, first, last);     //@ left
    root.right = keepRange(root.right, first, last);   //@ right
    return root;                                 //@ stay
  }
}
`,
        cpp: `
TreeNode* keepRange(TreeNode* root, int first, int last) {
  if (!root) return nullptr;                     //@ empty
  if (root->value < first) return keepRange(root->right, first, last);   //@ small
  if (root->value > last) return keepRange(root->left, first, last);     //@ large
  root->left = keepRange(root->left, first, last);     //@ left
  root->right = keepRange(root->right, first, last);   //@ right
  return root;                                   //@ stay
}
`,
      },
    },
    {
      id: 'cut-along-two-edges',
      name: 'Cut only along the two edges',
      time: 'O(h)', space: 'O(1)',
      cost: 'After the new root is found, the walk goes down once along the lower edge and once along the upper one. Each has at most h nodes, however many are cut off.',
      idea: [
        'First find the new root: as long as the root does not fit, go right if it is too small and left if it is too large.',
        'Everything on the right of this root is large enough. So numbers that are too small hang only on its left. Is the left child too small, its right child moves up, until one fits. Then go on from that one to the left.',
        'From each node on this edge the whole right side stays as it is, and nobody has to look at it. The upper edge works the same way with left and right swapped.',
      ],
      right: 'Stand at a node of the lower edge. It fits, so all on its right are larger than it and not too small. If one of them is too large, that is the work of the other edge. So for the lower bound there is only something to do on the left. Each step takes that whole left side as its next task, until it is empty.',
      use: 'When the tree is large and most of it stays, or when there is no room for a recursion.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, first, last }) {
        const kids = kidsOf(cells)
        let root = cells.length ? 0 : null
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: shown(cells, kids, root, tone) })
        if (root === null) yield draw('done', 'The tree is empty, there is nothing to cut.')
        while (root !== null && (cells[root] < first || cells[root] > last)) {
          const small = cells[root] < first, next = kids[root][small ? 1 : 0], lost = kids[root][small ? 0 : 1]
          yield draw('root', `${cells[root]} is too ${small ? 'small' : 'large'} to be the root, so its whole ${small ? 'left' : 'right'} side drops out with it. ${next === null ? 'Nothing else is there.' : `Try ${cells[next]}.`}`, { bad: [root, ...under(kids, lost)] })
          root = next
        }
        if (root === null) { yield draw('done', 'No node fits, so the tree is empty.'); return [] }
        yield draw('root', `${cells[root]} fits between ${first} and ${last}, so it is the root of the result.`, { now: [root] }, { root: cells[root] })
        const whole = [root]
        for (const side of [0, 1]) {
          const [word, other, much] = side ? ['right', 'left', 'large'] : ['left', 'right', 'small'], fits = (i) => (side ? cells[i] <= last : cells[i] >= first), [walk, off] = side ? ['high', 'offHigh'] : ['low', 'offLow']
          let node = root
          while (node !== null) {
            const kid = kids[node][side], safe = kid === null ? [] : under(kids, kids[kid][1 - side]), kept = whole.filter((i) => i !== node)
            if (kid === null) { yield draw(walk, `Nothing hangs on the ${word} of ${cells[node]}. ${side ? 'The upper' : 'The lower'} edge is done.`, { kept, now: [node] }, { node: cells[node] }); break }
            if (fits(kid)) {
              yield draw(walk, `${cells[kid]} on the ${word} of ${cells[node]} fits. ${safe.length ? `All on its ${other} is ${side ? 'smaller' : 'larger'} still, so nobody has to look at it.` : `Nothing hangs on its ${other}.`} Go down to ${cells[kid]}.`, { kept, now: [node], good: [kid], pair: safe }, { node: cells[node] })
              node = kid
              whole.push(kid)
              continue
            }
            const next = kids[kid][1 - side]
            yield draw(off, `${cells[kid]} on the ${word} of ${cells[node]} is too ${much}. Cut it off, ${next === null ? 'and nothing takes its place' : `and ${cells[next]} from its ${other} side moves up`}.`, { kept, now: [node], bad: [kid, ...under(kids, kids[kid][side])], pair: under(kids, next) }, { node: cells[node] })
            kids[node][side] = next
          }
        }
        yield draw('done', 'Both edges are clean, and all that lies between them was fine from the start.', { good: under(kids, root) })
        return listOf(cells, kids, root)
      },
      code: {
        python: `
def keep_range(root, first, last):
    while root and not first <= root.value <= last:   #@ root
        root = root.right if root.value < first else root.left   #@ root
    node = root
    while node:
        while node.left and node.left.value < first:
            node.left = node.left.right          #@ offLow
        node = node.left                         #@ low
    node = root
    while node:
        while node.right and node.right.value > last:
            node.right = node.right.left         #@ offHigh
        node = node.right                        #@ high
    return root                                  #@ done
`,
        js: `
function keepRange(root, first, last) {
  while (root && (root.value < first || root.value > last)) {   //@ root
    root = root.value < first ? root.right : root.left;   //@ root
  }
  for (let node = root; node; node = node.left) {   //@ low
    while (node.left && node.left.value < first) {
      node.left = node.left.right;               //@ offLow
    }
  }
  for (let node = root; node; node = node.right) {   //@ high
    while (node.right && node.right.value > last) {
      node.right = node.right.left;              //@ offHigh
    }
  }
  return root;                                   //@ done
}
`,
        java: `
class Solution {
  static TreeNode keepRange(TreeNode root, int first, int last) {
    while (root != null && (root.value < first || root.value > last)) {   //@ root
      root = root.value < first ? root.right : root.left;   //@ root
    }
    for (TreeNode node = root; node != null; node = node.left) {   //@ low
      while (node.left != null && node.left.value < first) {
        node.left = node.left.right;             //@ offLow
      }
    }
    for (TreeNode node = root; node != null; node = node.right) {   //@ high
      while (node.right != null && node.right.value > last) {
        node.right = node.right.left;            //@ offHigh
      }
    }
    return root;                                 //@ done
  }
}
`,
        cpp: `
TreeNode* keepRange(TreeNode* root, int first, int last) {
  while (root && (root->value < first || root->value > last)) {   //@ root
    root = root->value < first ? root->right : root->left;   //@ root
  }
  for (TreeNode* node = root; node; node = node->left) {   //@ low
    while (node->left && node->left->value < first) {
      node->left = node->left->right;            //@ offLow
    }
  }
  for (TreeNode* node = root; node; node = node->right) {   //@ high
    while (node->right && node->right->value > last) {
      node->right = node->right->left;           //@ offHigh
    }
  }
  return root;                                   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Throws a node out together with everything below it',
      js: `
function keepRange(root, first, last) {
  if (!root || root.value < first || root.value > last) return null;
  root.left = keepRange(root.left, first, last);
  root.right = keepRange(root.right, first, last);
  return root;
}
`,
    },
    {
      name: 'Lets a child move up without looking at it again',
      js: `
function keepRange(root, first, last) {
  if (!root) return null;
  if (root.value < first) root = root.right;
  else if (root.value > last) root = root.left;
  if (!root) return null;
  root.left = keepRange(root.left, first, last);
  root.right = keepRange(root.right, first, last);
  return root;
}
`,
    },
    {
      name: 'Never takes the root itself out',
      js: `
function keepRange(root, first, last) {
  if (!root) return null;
  for (let node = root; node; node = node.left) while (node.left && node.left.value < first) node.left = node.left.right;
  for (let node = root; node; node = node.right) while (node.right && node.right.value > last) node.right = node.right.left;
  return root;
}
`,
    },
    {
      name: 'Builds a new low tree from the numbers that stay',
      js: `
function keepRange(root, first, last) {
  const values = [];
  const read = (node) => {
    if (!node) return;
    read(node.left);
    if (node.value >= first && node.value <= last) values.push(node.value);
    read(node.right);
  };
  read(root);
  const build = (lo, hi) => {
    if (lo > hi) return null;
    const middle = (lo + hi) >> 1;
    return { value: values[middle], left: build(lo, middle - 1), right: build(middle + 1, hi) };
  };
  return build(0, values.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the good part of a branch', text: 'A node that is too small can have numbers on its right that fit. If you hang nothing in its place, they are gone. Hand on its right side instead.', wrong: 'Throws a node out together with everything below it', shows: { root: [9, 2, null, null, 5], first: 4, last: 9 } },
    { title: 'Checking only once', text: 'The child that moves up can be too small as well, and the next one too. So this is a loop or another call, never a single `if`.', wrong: 'Lets a child move up without looking at it again', shows: { root: [9, 7, null, 2], first: 1, last: 5 } },
    { title: 'Holding on to the old root', text: 'The root is a node like all others and may have to go. Then another node is on top, and that one has to be returned.', wrong: 'Never takes the root itself out', shows: { root: [9, 5], first: 1, last: 6 } },
    { title: 'Collecting and building anew', text: 'The numbers are right then, but the shape is another one. The task wants every picture below the same ones as before.', wrong: 'Builds a new low tree from the numbers that stay', shows: { root: [3, 2, null, 1], first: 1, last: 3 } },
  ],
  questions: [
    { q: 'Why is there only one right tree?', a: 'For two numbers that stay, the task fixes whether one hangs below the other. The order fixes on which side. Together that leaves one shape. It is the same tree you get if you take the root-first list of the old tree, strike the others and insert the rest one by one.' },
    { q: 'Can the tree get deeper by cutting?', a: 'No. Nodes only move up. Each way from the root down loses nodes and never gains one, so the number of levels stays the same or falls.' },
    { q: 'How can O(h) be enough if thousands of nodes disappear?', a: 'A whole side is cut off by changing one arrow. Nobody has to visit the nodes in it. Only in a language without a garbage collector does somebody have to give their memory back, and that takes a step for each.' },
    { q: 'Is it the same as deleting the values one by one?', a: 'Not with the usual deletion. When a node has two children, that one moves the next larger value up, and then some nodes are no longer below the same ones. Here a removed node always has one side that is lost, so this case never comes up.' },
    { q: 'What if I need the parts that were cut off?', a: 'Then the task is called a split: the same walk along an edge, but what is cut off is hung together to a second tree. Trees with priorities do their insertions and deletions with it.' },
  ],
  related: ['delete-from-a-search-tree', 'tree-from-keys-and-priorities', 'sum-of-a-range-in-a-search-tree', 'is-it-a-search-tree'],
}
