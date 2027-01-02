// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// What falls off when the thread above place i is cut, as a list level by level.
function piece(cells, i) {
  const kids = kidsOf(cells), out = [cells[i]], waiting = [i]
  for (const at of waiting) for (const k of kids[at]) { out.push(k === null ? null : cells[k]); if (k !== null) waiting.push(k) }
  while (out.at(-1) === null) out.pop()
  return out
}
// Figures one below the other, at most 480, and below the last one the rest in full levels.
function deep(n) {
  const long = n < 4 ? n : Math.min(480, n >> 1), cells = [1]
  for (let i = 1; i < long; i++) cells.push(1, null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push(1)
  return cells
}
const chain = (n, last) => [1, ...Array.from({ length: 2 * n - 3 }, (_, i) => (i % 2 ? null : i === 2 * n - 4 ? last : 1))]
const size = (cells) => cells.filter((v) => v !== null).length
const figures = (n) => `${n} ${n === 1 ? 'figure' : 'figures'}`
// Compares two pieces from the top. `fits` are the places that are equal, up to the first difference.
function compare(a, b, i, j) {
  const [ka, kb] = [kidsOf(a), kidsOf(b)], fits = []
  const walk = (x, y, side, up) => {
    if (x === null && y === null) return null
    if (x === null || y === null) return { more: x, less: y, side, up }
    if (a[x] !== b[y]) return { x, y }
    fits.push([x, y])
    return walk(ka[x][0], kb[y][0], 'left', [x, y]) ?? walk(ka[x][1], kb[y][1], 'right', [x, y])
  }
  return { odd: walk(i, j), fits }
}
function verdict(a, b, { odd, fits }) {
  if (!odd) return 'All figures fit, and nothing is left over on either side.'
  if (odd.x !== undefined) return fits.length ? `${fits.length === 1 ? `The ${b[fits[0][1]]} fits` : `${figures(fits.length)} fit`}, but then ${a[odd.x]} meets ${b[odd.y]}.` : `${a[odd.x]} is not ${b[odd.y]}, so they differ at once.`
  return `${fits.length === 1 ? `The ${b[0]} fits` : `${fits.map(([, y]) => b[y]).join(', ')} fit`}, but on the ${odd.side} of ${a[odd.up[0]]} hangs ${odd.more === null ? `nothing, and a ${b[odd.less]} in the small one` : `a ${a[odd.more]}, and nothing in the small one`}.`
}
const marks = (c, i, j) => [{ good: c.odd ? [] : c.fits.map(([x]) => x), pair: c.odd ? c.fits.map(([x]) => x) : [], bad: c.odd ? [c.odd.x ?? c.odd.more ?? c.odd.up?.[0] ?? i].filter((x) => x !== null) : [] }, { good: c.odd ? [] : c.fits.map(([, y]) => y), pair: c.odd ? c.fits.map(([, y]) => y) : [], bad: c.odd ? [c.odd.y ?? c.odd.less ?? c.odd.up?.[1] ?? j].filter((x) => x !== null) : [] }]

export default {
  rank: 475,
  title: 'Is one tree part of another',
  known: ['Knuth-Morris-Pratt algorithm'],
  also: ['subtree of another tree', 'check for a subtree', 'tree contains tree'],
  level: 'easy',
  tags: ['tree', 'recursion', 'depth-first search', 'string matching'],
  topics: ['trees', 'kmp'],
  about: 'Cut one thread of a large hanging mobile. Can the piece that falls down be just like the small mobile in your hand?',

  task: [
    'A mobile is made of figures on threads: below each one hang at most two others, one on the left and one on the right. If you cut the thread above a figure, it falls down with everything that hangs below it. The value of a node is the number of its figure, and figures with the same number look the same.',
    'You get the root of a `large` mobile and that of a `small` one. Return true if there is a thread in the large one where you can cut so that the fallen piece looks exactly like the small one. The thread above the top figure counts too, then the whole mobile falls. Both have at least one figure. The examples list each mobile level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'canCutOut',
    takes: {
      large: { type: 'tree', label: 'Large mobile, level by level', min: -1000, max: 1000, least: 1, upTo: 50000, most: 10 },
      small: { type: 'tree', label: 'Small mobile, level by level', min: -1000, max: 1000, least: 1, upTo: 50000, most: 7 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { large: [3, 5, 5, 2, 8, 2, 8, null, null, 1, 9], small: [5, 2, 8] }, out: true, why: 'Cut above the right 5: exactly 5, 2 and 8 fall down. Above the left 5 it would not work, because 1 and 9 hang below its 8.' },
    { in: { large: [3, 5, 6, 2, 8, null, null, null, null, 1], small: [5, 2, 8] }, out: false, why: 'The three figures are there and hang the right way, but a 1 falls down with them.' },
    { in: { large: [4, 9, 6, null, 7], small: [9, 7] }, out: false, why: 'In the large mobile the 7 hangs on the right of the 9, in the small one on the left.' },
  ],
  limits: [
    { is: '1 to 50,000 figures in each mobile', so: 'Every figure can be the top of the piece. Comparing the whole small mobile at each of them can take very long.' },
    { is: 'At most 500 levels', so: 'If a function calls itself for each level, 500 calls are open. All four languages take that.', met: ({ large }) => levels(large) === 500 },
    { is: 'Numbers from -1,000 to 1,000', so: 'Many figures can have the same number, so the number of the top figure does not tell you where to cut.', met: ({ large }) => large.includes(-1000) && large.includes(1000) },
  ],
  hints: [
    'First solve a smaller question: do two given mobiles look the same? Then you only need to know where to ask it.',
    'If a figure is found whose piece begins like the small mobile, but more hangs below, does it help? What must be true at the lower ends?',
    'How many figures does the small mobile have, and how many fall down at a given cut? At which cuts is a comparison worth it at all, and can two of these pieces overlap?',
  ],
  asks: {
    views: { large: { type: 'tree', label: 'large mobile' }, small: { type: 'tree', label: 'small mobile' } },
    *steps({ large, small }) {
      const draw = (say, a = {}, b = {}) => ({ say, large: { cells: large, tone: a }, small: { cells: small, tone: b } })
      yield draw('Two mobiles. Is there a thread in the large one where you can cut and get exactly the small one?')
      yield draw('Whoever cuts above the 8 on the left gets the 8, the 1 and the 9. Everything below falls down with it.', { now: [4, 9, 10] })
      yield draw('Cut above the left 5. It begins like the small one: 5, 2, 8. But 1 and 9 come down too, so this does not count.', { pair: [1, 3, 4], bad: [9, 10] }, { pair: [0, 1, 2] })
      yield draw('Cut above the right 5. A 5 falls down, a 2 on its left, an 8 on its right, and nothing else.', { good: [2, 5, 6] }, { good: [0, 1, 2] })
      yield draw('One such place is enough, so the answer is true.', { good: [2, 5, 6] }, { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'Both have one equal figure', in: { large: [6], small: [6] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The right number, but not alone', in: { large: [6, null, 2], small: [6] }, breaks: 'Code that does not notice that more hangs below, or that writes down the numbers without the sides.', catches: ['Does not notice that more hangs below', 'Writes down the numbers without the sides'] },
    { name: 'Equal figures in a row', in: { large: [1, 1, null, 1, null, 1, null, 1], small: [1, 1, null, 1, null, 1] }, breaks: 'Code that tries only the first figure with the right number.', catches: ['Tries only the first figure with the right number'] },
    { name: 'Only the last figure differs', in: { large: [7, 5, 4, 2, 8], small: [5, 2, 9] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Only a figure at the bottom', in: { large: [8, 6, 7, 5, 4], small: [4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The parts lie apart', in: { large: [5, 9, 8, 2], small: [5, 2, 8] }, breaks: 'Code that searches and compares with one and the same function.', catches: ['Searches and compares with one and the same function'] },
    { name: 'One figure in between', in: { large: [6, 3, null, 4], small: [6, 4] }, breaks: 'Code that searches and compares with one and the same function.', catches: ['Searches and compares with one and the same function'] },
    { name: 'Equal figures, one more below', in: { large: [1, 1, 1, 1, 1, 1], small: [1, 1, 1, 1] }, breaks: 'Code that does not notice that more hangs below, or that writes down the numbers without the sides.', catches: ['Does not notice that more hangs below', 'Writes down the numbers without the sides'] },
    { name: 'Smallest and largest number', in: { large: [0, -1000, 1000, 1000], small: [-1000, 1000] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: '500 levels, one figure differs', in: { large: chain(500, 1), small: chain(300, 2) }, breaks: 'Code that searches and compares with one and the same function.', catches: ['Searches and compares with one and the same function'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.' },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n = r.int(1, 10)) {
    const large = r.tree(n, 1, n > 11 ? 9 : 4), places = large.map((_, i) => i).filter((i) => large[i] !== null)
    let small = n > 11 ? [...large] : piece(large, r.pick(places))
    while (n <= 11 && size(small) > 7) small = piece(large, r.pick(places))
    const kind = r.int(1, 10)
    if (kind > 5 && kind < 8) small[small.length - 1] = r.int(1, 4)
    if (kind === 8 && small.length > 1) { small.pop(); while (small.at(-1) === null) small.pop() }
    if (kind > 8 && n <= 11) small = r.tree(r.int(1, 3), 1, 4)
    return { large, small }
  },
  worst: (n) => ({ large: deep(n), small: chain(Math.max(2, Math.min(240, n >> 2)), 2) }),

  approaches: [
    {
      id: 'every-cut',
      name: 'Compare at every figure',
      time: 'O(n · m)', space: 'O(h)',
      cost: 'n figures in the large mobile, m in the small one. At each of the n you may compare up to m before a difference turns up. One call is open for each level, h of them at most.',
      idea: [
        'Write a function that says whether two mobiles look the same: equal numbers at the top, the same on the left, the same on the right. Two gaps are equal, a gap and a figure are not.',
        'Then go through the large mobile and ask this question at every figure, as if you had cut right above it. The first yes is the answer.',
      ],
      right: 'Each cut lies above exactly one figure, and at each figure the fallen piece is compared as a whole. Comparing also ends at the gaps: a figure too many or too few is noticed there. So a yes means equal in every place, and if there is a right cut, it is tried.',
      use: 'Good enough in most cases, since two pieces usually differ after one or two figures. It gets slow if many figures have the same number.',
      views: { large: { type: 'tree', label: 'large mobile' }, small: { type: 'tree', label: 'small mobile' } },
      *steps({ large, small }) {
        const kids = kidsOf(large), done = []
        let looks = 0
        const draw = (at, say, a, b) => ({ at, say, vars: { comparisons: looks }, large: { cells: large, tone: { kept: done, ...a } }, small: { cells: small, tone: b } })
        function* cut(i) {
          const c = compare(large, small, i, 0)
          looks += c.fits.length + (c.odd ? 1 : 0)
          yield draw(['here', c.odd && c.odd.x === undefined ? 'gap' : 'pair', ...(c.odd ? ['below'] : [])], `${done.length ? `Cut above ${large[i]}.` : 'Try every cut, the one at the very top first.'} ${verdict(large, small, c)}${c.odd ? '' : ' True.'}`, ...marks(c, i, 0))
          if (!c.odd) return true
          done.push(i)
          for (const k of kids[i]) if (k !== null && (yield* cut(k))) return true
          return false
        }
        if (yield* cut(0)) return true
        yield draw('none', 'Every figure was the top once, and no piece looks like the small mobile: false.', {}, {})
        return false
      },
      code: {
        python: `
def same(a, b):
    if not a or not b:
        return a is b                                                    #@ gap
    if a.value != b.value:                                               #@ pair
        return False
    return same(a.left, b.left) and same(a.right, b.right)

def can_cut_out(large, small):
    if not large:
        return False                                                     #@ none
    if same(large, small):                                               #@ here
        return True
    return can_cut_out(large.left, small) or can_cut_out(large.right, small)  #@ below
`,
        js: `
function same(a, b) {
  if (!a || !b) return a === b;                                          //@ gap
  if (a.value !== b.value) return false;                                 //@ pair
  return same(a.left, b.left) && same(a.right, b.right);
}

function canCutOut(large, small) {
  if (!large) return false;                                              //@ none
  if (same(large, small)) return true;                                   //@ here
  return canCutOut(large.left, small) || canCutOut(large.right, small);  //@ below
}
`,
        java: `
class Solution {
  static boolean same(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b;                           //@ gap
    if (a.value != b.value) return false;                                //@ pair
    return same(a.left, b.left) && same(a.right, b.right);
  }

  static boolean canCutOut(TreeNode large, TreeNode small) {
    if (large == null) return false;                                     //@ none
    if (same(large, small)) return true;                                 //@ here
    return canCutOut(large.left, small) || canCutOut(large.right, small); //@ below
  }
}
`,
        cpp: `
bool same(TreeNode* a, TreeNode* b) {
  if (!a || !b) return a == b;                                           //@ gap
  if (a->value != b->value) return false;                                //@ pair
  return same(a->left, b->left) && same(a->right, b->right);
}

bool canCutOut(TreeNode* large, TreeNode* small) {
  if (!large) return false;                                              //@ none
  if (same(large, small)) return true;                                   //@ here
  return canCutOut(large->left, small) || canCutOut(large->right, small); //@ below
}
`,
      },
    },
    {
      id: 'write-and-search',
      name: 'Write both down and search one in the other',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Writing down takes one step for each figure. The search goes through the long list once and never back, as when a word is looked for in a text.',
      idea: [
        'Write a mobile down as a row: a figure first, then everything on its left, then everything on its right. Draw the threads next to each number: `5/` has one to the left, `5\\` one to the right, `5^` both, and a plain `5` has none.',
        'What falls down at one cut stands side by side in this row. So the question becomes: does the short row occur in the long one? The search by Knuth, Morris and Pratt answers that without ever going back in the long row.',
        'First the short row is compared with itself. For each place, `border` says how many figures ending there are the same as those at the beginning of the row: for `3/ 3/ 5` that is 0, 1, 0. The whole beginning itself does not count. After a mismatch, the number at the last place that fitted tells how many figures still fit, and the search goes on behind them.',
      ],
      right: 'The threads tell where a piece ends: read from any figure on, they say exactly how many more belong to it. So if the short row stands somewhere in the long one, the piece that begins there has the same figures at the same sides and ends at the same place. Without them a figure too many at the end would go unnoticed.',
      use: 'When you have a good text search at hand, or when several small mobiles are looked for in the same large one: it has to be written down only once.',
      views: { tree: { type: 'tree', label: 'large mobile' }, text: { type: 'row', label: 'large, written down' }, word: { type: 'row', label: 'small, laid below it', index: false } },
      *steps({ large, small }) {
        const write = (cells) => { const kids = kidsOf(cells), out = []; const walk = (i) => { if (i === null) return; out.push(i); walk(kids[i][0]); walk(kids[i][1]) }; walk(0); return [out, out.map((i) => `${cells[i]}${kids[i].every((k) => k !== null) ? '^' : kids[i][0] !== null ? '/' : kids[i][1] !== null ? '\\' : ''}`)] }
        const [order, text] = write(large), [, word] = write(small), m = word.length, border = [0]
        for (let i = 1, j = 0; i < m; i++) { while (j && word[i] !== word[j]) j = border[j - 1]; if (word[i] === word[j]) j++; border.push(j) }
        const span = (a, n) => Array.from({ length: n }, (_, k) => a + k)
        const draw = (at, say, shift, tone = {}, tree = {}, vars = {}) => ({ at, say, vars, tree: { cells: large, tone: tree }, text: { cells: text, tone: tone.text ?? {} }, word: { cells: word, shift, tone: tone.word ?? {} } })
        yield draw('write', 'Write both down: a figure, then its left side, then its right side. / is a thread to the left, \\ one to the right, ^ both. Now search the short row in the long one.', 0)
        const known = border.some((b) => b)
        yield draw('border', known ? `Before the search: how much of the beginning of the short row comes again at each place? That is ${border.join(', ')}. It tells how far to move on.` : 'No part of the short row begins like the row itself. So after a mismatch it moves on behind everything that fitted.', 0)
        let j = 0
        for (let i = 0; i < text.length; i++) {
          let moved = ''
          const had = j, from = i - j
          while (j && text[i] !== word[j]) j = border[j - 1]
          if (had !== j) { yield draw('move', `At place ${i} the long row has ${text[i]}, the short one ${word[had]}. ${figures(had)} fitted, ${j ? `and the last ${j} of them ${j === 1 ? 'is' : 'are'} its beginning again. Move the row there` : 'so move the row on behind them'}.`, from, { text: { pair: span(from, had), bad: [i] }, word: { pair: span(0, had), bad: [had] } }, { pair: order.slice(from, i), bad: [order[i]] }, { i, j: had }); moved = 'Now ' }
          const start = i - j
          if (text[i] === word[j]) {
            j++
            const all = j === m
            yield draw(all ? ['fit', 'next', 'found'] : ['fit', 'next'], all ? `${moved || 'Place '}${i}: ${text[i]} fits as well, and the short row is complete. This piece is the small mobile: true.` : `Place ${i}: ${text[i]} fits. Next must come ${word[j]}.`, start, { text: { good: span(start, j) }, word: { good: span(0, j) } }, { good: order.slice(start, i + 1) }, { i, j })
            if (all) return true
          } else yield draw('fit', `Place ${i}: ${text[i]} is not ${word[0]}. Move on by one.`, Math.min(start, text.length - 1), { text: { bad: [i] }, word: { bad: [0] } }, { bad: [order[i]] }, { i, j })
        }
        yield draw('end', 'The long row is through, and the short one was never complete: false.', 0)
        return false
      },
      code: {
        python: `
def written(node, out):
    if node:
        sides = (2 if node.left else 0) + (1 if node.right else 0)
        out.append((node.value, sides))                #@ write
        written(node.left, out)
        written(node.right, out)
    return out

def can_cut_out(large, small):
    text, word = written(large, []), written(small, [])
    border = [0]
    j = 0
    for i in range(1, len(word)):
        while j and word[i] != word[j]:
            j = border[j - 1]
        if word[i] == word[j]:
            j += 1
        border.append(j)                               #@ border
    j = 0
    for figure in text:
        while j and figure != word[j]:
            j = border[j - 1]                          #@ move
        if figure == word[j]:                          #@ fit
            j += 1                                     #@ next
        if j == len(word):
            return True                                #@ found
    return False                                       #@ end
`,
        js: `
function written(node, out) {
  if (node) {
    const sides = (node.left ? 2 : 0) + (node.right ? 1 : 0);
    out.push(node.value * 4 + sides);                  //@ write
    written(node.left, out);
    written(node.right, out);
  }
  return out;
}

function canCutOut(large, small) {
  const text = written(large, []), word = written(small, []);
  const border = [0];
  for (let i = 1, j = 0; i < word.length; i++) {
    while (j > 0 && word[i] !== word[j]) { j = border[j - 1]; }
    if (word[i] === word[j]) j++;
    border.push(j);                                    //@ border
  }
  let j = 0;
  for (const figure of text) {
    while (j > 0 && figure !== word[j]) { j = border[j - 1]; }  //@ move
    if (figure === word[j]) j++;                       //@ fit next
    if (j === word.length) return true;                //@ found
  }
  return false;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> written(TreeNode node, List<Integer> out) {
    if (node != null) {
      int sides = (node.left != null ? 2 : 0) + (node.right != null ? 1 : 0);
      out.add(node.value * 4 + sides);                 //@ write
      written(node.left, out);
      written(node.right, out);
    }
    return out;
  }

  static int[] row(TreeNode root) {
    return written(root, new ArrayList<>()).stream().mapToInt(x -> x).toArray();
  }

  static boolean canCutOut(TreeNode large, TreeNode small) {
    int[] text = row(large), word = row(small), border = new int[word.length];
    for (int i = 1, j = 0; i < word.length; i++) {
      while (j > 0 && word[i] != word[j]) j = border[j - 1];
      if (word[i] == word[j]) j++;
      border[i] = j;                                   //@ border
    }
    int j = 0;
    for (int figure : text) {
      while (j > 0 && figure != word[j]) j = border[j - 1];  //@ move
      if (figure == word[j]) j++;                      //@ fit next
      if (j == word.length) return true;               //@ found
    }
    return false;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void write(TreeNode* node, vector<int>& out) {
  if (!node) return;
  int sides = (node->left ? 2 : 0) + (node->right ? 1 : 0);
  out.push_back(node->value * 4 + sides);              //@ write
  write(node->left, out);
  write(node->right, out);
}

bool canCutOut(TreeNode* large, TreeNode* small) {
  vector<int> text, word;
  write(large, text);
  write(small, word);
  int m = word.size();
  vector<int> border(m, 0);
  for (int i = 1, j = 0; i < m; i++) {
    while (j > 0 && word[i] != word[j]) j = border[j - 1];
    if (word[i] == word[j]) j++;
    border[i] = j;                                     //@ border
  }
  int j = 0;
  for (int figure : text) {
    while (j > 0 && figure != word[j]) j = border[j - 1];  //@ move
    if (figure == word[j]) j++;                        //@ fit next
    if (j == m) return true;                           //@ found
  }
  return false;                                        //@ end
}
`,
      },
    },
    {
      id: 'right-size',
      name: 'Compare only pieces of the right size',
      time: 'O(n + m)', space: 'O(h)',
      cost: 'One walk counts the figures of all pieces. The pieces with m figures share none with each other, so all comparisons together look at n figures at most.',
      idea: [
        'Two mobiles that look the same have the same number of figures. So count the small one first: m figures. In the large one a cut is only worth a comparison if exactly m figures fall down there.',
        'The sizes come for free in a walk from the bottom up: a piece has as many figures as its left and right side together, and one more. Compare whenever this number is m.',
      ],
      right: 'A piece with another number of figures cannot be equal, so nothing is lost by skipping it. And it stays fast, because two different pieces with m figures never overlap: if one contained the other, it would have at least one figure more. So each figure of the large mobile takes part in one comparison at most.',
      use: 'The best choice here: little code, no text search, and no input that makes it slow.',
      views: { large: { type: 'tree', label: 'large mobile, below: figures of the piece' }, small: { type: 'tree', label: 'small mobile' } },
      *steps({ large, small }) {
        const kids = kidsOf(large), done = [], notes = {}, m = size(small), tried = []
        let found = false
        const all = (i) => (i === null ? [] : [i, ...kids[i].flatMap(all)])
        const draw = (at, say, a, b = {}, vars = {}) => ({ at, say, vars: { wanted: m, ...vars }, large: { cells: large, tone: { kept: done, ...a }, notes: { ...notes } }, small: { cells: small, tone: b } })
        yield draw('wanted', `The small mobile has ${figures(m)}. Only a cut where exactly ${m} ${m === 1 ? 'figure falls' : 'fall'} down can give the same.`, {}, { now: small.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0) })
        function* walk(i) {
          if (i === null) return 0
          const [l, r] = [yield* walk(kids[i][0]), yield* walk(kids[i][1])]
          if (found) return 0
          const n = l + r + 1
          notes[i] = n
          if (n !== m) { yield draw('size', `${l + r ? `Below ${large[i]} hang ${l} + ${r}, with itself that makes ${n}` : done.length ? `The ${large[i]} hangs alone: 1` : `Nothing hangs below ${large[i]}, so 1 figure falls down`}. ${n < m ? 'Too few' : 'Too many'}, ${done.length > 1 ? 'go on.' : 'so there is nothing to compare.'}`, { now: [i] }, {}, { size: n }); done.push(i); return n }
          const c = compare(large, small, i, 0), other = tried.length > 0
          tried.push(i)
          yield draw(['size', 'compare'], `${figures(n)} fall down at ${large[i]}, the right number.${other ? ' It shares none with the piece compared before.' : ' Now compare.'} ${verdict(large, small, c)}`, { pair: all(i), ...marks(c, i, 0)[0] }, marks(c, i, 0)[1], { size: n })
          if (!c.odd) found = true
          done.push(i)
          return n
        }
        yield* walk(0)
        yield draw('end', found ? 'One right cut is enough: true.' : tried.length ? 'No piece of this size looks like the small mobile: false.' : `No cut lets exactly ${m} fall down: false, without a single comparison.`, found ? { good: all(tried.at(-1)) } : {})
        return found
      },
      code: {
        python: `
def same(a, b):
    if not a or not b:
        return a is b
    return a.value == b.value and same(a.left, b.left) and same(a.right, b.right)

def can_cut_out(large, small):
    def count(node):
        return count(node.left) + count(node.right) + 1 if node else 0

    wanted = count(small)                                    #@ wanted
    found = False

    def walk(node):
        nonlocal found
        if not node or found:
            return 0
        size = walk(node.left) + walk(node.right) + 1        #@ size
        if size == wanted and same(node, small):             #@ compare
            found = True
        return size

    walk(large)
    return found                                             #@ end
`,
        js: `
function same(a, b) {
  if (!a || !b) return a === b;
  return a.value === b.value && same(a.left, b.left) && same(a.right, b.right);
}

function count(node) {
  return node ? count(node.left) + count(node.right) + 1 : 0;
}

function canCutOut(large, small) {
  const wanted = count(small);                               //@ wanted
  let found = false;
  function walk(node) {
    if (!node || found) return 0;
    const size = walk(node.left) + walk(node.right) + 1;     //@ size
    if (size === wanted && same(node, small)) found = true;  //@ compare
    return size;
  }
  walk(large);
  return found;                                              //@ end
}
`,
        java: `
class Solution {
  static int wanted;
  static boolean found;

  static boolean canCutOut(TreeNode large, TreeNode small) {
    wanted = count(small);                                   //@ wanted
    found = false;
    walk(large, small);
    return found;                                            //@ end
  }

  static int walk(TreeNode node, TreeNode small) {
    if (node == null || found) return 0;
    int size = walk(node.left, small) + walk(node.right, small) + 1;  //@ size
    if (size == wanted && same(node, small)) found = true;   //@ compare
    return size;
  }

  static int count(TreeNode node) {
    return node == null ? 0 : count(node.left) + count(node.right) + 1;
  }

  static boolean same(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b;
    return a.value == b.value && same(a.left, b.left) && same(a.right, b.right);
  }
}
`,
        cpp: `
bool same(TreeNode* a, TreeNode* b) {
  if (!a || !b) return a == b;
  return a->value == b->value && same(a->left, b->left) && same(a->right, b->right);
}

int figures(TreeNode* node) {
  return node ? figures(node->left) + figures(node->right) + 1 : 0;
}

int walk(TreeNode* node, TreeNode* small, int wanted, bool& found) {
  if (!node || found) return 0;
  int left = walk(node->left, small, wanted, found);
  int size = left + walk(node->right, small, wanted, found) + 1;   //@ size
  if (size == wanted && same(node, small)) found = true;     //@ compare
  return size;
}

bool canCutOut(TreeNode* large, TreeNode* small) {
  int wanted = figures(small);                               //@ wanted
  bool found = false;
  walk(large, small, wanted, found);
  return found;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not notice that more hangs below',
      js: `
function canCutOut(large, small) {
  const begins = (a, b) => !b || (!!a && a.value === b.value && begins(a.left, b.left) && begins(a.right, b.right));
  return !!large && (begins(large, small) || canCutOut(large.left, small) || canCutOut(large.right, small));
}
`,
    },
    {
      name: 'Tries only the first figure with the right number',
      js: `
function canCutOut(large, small) {
  const same = (a, b) => (!a || !b ? a === b : a.value === b.value && same(a.left, b.left) && same(a.right, b.right));
  const find = (node) => (!node || node.value === small.value ? node : find(node.left) || find(node.right));
  return same(find(large), small);
}
`,
    },
    {
      name: 'Writes down the numbers without the sides',
      js: `
function canCutOut(large, small) {
  const row = (node) => (node ? ',' + node.value + row(node.left) + row(node.right) : '');
  return (row(large) + ',').includes(row(small) + ',');
}
`,
    },
    {
      name: 'Searches and compares with one and the same function',
      js: `
function canCutOut(large, small) {
  if (!small) return !large;
  if (!large) return false;
  if (large.value === small.value && canCutOut(large.left, small.left) && canCutOut(large.right, small.right)) return true;
  return canCutOut(large.left, small) || canCutOut(large.right, small);
}
`,
    },
  ],
  mistakes: [
    { title: 'Being content with a good beginning', text: 'If you stop as soon as the small mobile is used up, you miss what else hangs there. Everything below a cut falls down, so a gap in the small one has to be a gap in the large one too.', wrong: 'Does not notice that more hangs below', shows: { large: [5, 2, null, 7], small: [5, 2] } },
    { title: 'Trying only one place', text: 'The number of the top figure can occur many times. If the comparison fails at the first of them, you have to go on looking, also below that figure.', wrong: 'Tries only the first figure with the right number', shows: { large: [4, 4, null, 3], small: [4, 3] } },
    { title: 'Writing down only the numbers', text: 'The row 9, 7 stands for two mobiles: the 7 may hang on the left or on the right. Note the sides, or a mark for every gap, otherwise different trees give the same text.', wrong: 'Writes down the numbers without the sides', shows: { large: [9, null, 7], small: [9, 7] } },
    { title: 'Mixing the search with the comparison', text: 'Once a comparison has begun, the next figure has to hang right below. If the same function also goes on searching, it finds the 2 anywhere further down. Take two functions.', wrong: 'Searches and compares with one and the same function', shows: { large: [5, 9, null, 2], small: [5, 2] } },
  ],
  questions: [
    { q: 'Why can two pieces of the same size not overlap?', a: 'If two pieces have a figure in common, one hangs inside the other. Then the outer one has at least its own top figure more. So pieces with equally many figures are either the same one or lie completely apart.' },
    { q: 'Does it help to compare the heights instead?', a: 'It helps in the same way. Pieces with the same height cannot lie inside each other either, so a figure is compared once at most. The size rules out a little more, for the same work.' },
    { q: 'Is the simple way really that slow?', a: 'Only on special mobiles. If all figures have the same number and hang in long lines, each comparison goes down for a long time before it fails. With mixed numbers it ends after one or two steps.' },
    { q: 'What if I look for many small mobiles in the same large one?', a: 'Give every piece of the large one a number, the same number for pieces that look the same. Then each small mobile is numbered in the same way and looked up in a table.' },
    { q: 'Why not use the text search of my language?', a: 'You can, if every number together with its threads has a mark in front and behind, so that 2 is not found inside 12, and 8 not inside `8^`. The usual one is fast on normal texts, but some have a slow worst case.' },
  ],
  related: ['are-two-trees-the-same', 'find-a-word-in-a-text', 'size-of-every-subtree'],
}
