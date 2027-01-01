// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// The rows of the wall: for each picture its place in the list and its hook, counted from the first picture of its row.
function rowsOf(cells) {
  const kids = kidsOf(cells), rows = []
  let row = cells.length ? [[0, 0]] : []
  while (row.length) {
    const first = row[0][1]
    row = row.map(([i, hook]) => [i, hook - first])
    rows.push(row)
    row = row.flatMap(([i, hook]) => kids[i].map((k, side) => [k, 2 * hook + side])).filter(([k]) => k !== null)
  }
  return rows
}
const widthOf = (row) => row.at(-1)[1] + 1
const widest = (cells) => Math.max(...rowsOf(cells).map(widthOf))
// A tree of n pictures. Each one carries a state, and pick says which states hang below it.
function grow(n, start, pick) {
  const cells = [1], waiting = [start]
  let made = 1
  for (let i = 0; made < n; i++) for (const state of pick(waiting[i])) {
    if (state === null || made === n) { cells.push(null); continue }
    waiting.push(state)
    cells.push(made++ % 1000 + 1)
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
// Two edges that run apart over 20 rows until 1,000,000 hooks lie between them. Then the right one ends, and it begins again below the left one.
const FAR = (999999).toString(2)
const again = (n) => grow(n, [0, 'left'], ([row, side]) => {
  if (!row) return [[1, 'left'], [1, 'right']]
  if (side === 'left') return [row < FAR.length ? [row + 1, 'left'] : [0, 'left'], null]
  if (row === FAR.length) return [null, null]
  return FAR[row] === '1' ? [null, [row + 1, 'right']] : [[row + 1, 'right'], null]
})
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const hooks = (n) => (n === 1 ? '1 hook' : `${n} hooks`)
// One row as it is drawn: a dot is an empty hook. Long gaps are written as a number.
function rail(cells, row) {
  const out = [], pictures = []
  row.forEach(([i, hook], k) => {
    const gap = k ? hook - row[k - 1][1] - 1 : 0
    if (gap > 5) out.push(`${gap} ·`)
    else for (let j = 0; j < gap; j++) out.push('·')
    pictures.push(out.length)
    out.push(cells[i])
  })
  return { cells: out, pictures }
}

export default {
  rank: 12005,
  title: 'Widest level of a tree',
  also: ['maximum width of a binary tree', 'width of a level with gaps', 'largest distance between the ends of a level'],
  level: 'medium',
  parts: { 'binary-trees': 'levels-and-views' },
  tags: ['tree', 'breadth-first search', 'queue', 'maths'],
  topics: ['trees', 'queues'],
  about: 'Measure every level of a binary tree from its first to its last node, with the gaps in between, and take the widest.',

  task: [
    'Family pictures hang on a wall like a binary tree. Below every hook there are two hooks in the next row, one on the left and one on the right, whether a picture hangs on it or not. But a picture only hangs where the hook above it has one too.',
    'Every row with pictures gets a rail with lamps. It reaches from the first picture of the row to the last one and runs over all hooks in between, also over empty ones.',
    'You get the `root`, the picture at the top. Return how many hooks the longest rail covers. In the samples the wall is written down row by row. An empty hook below a picture is `null`, and hooks below an empty one are left out.',
  ],
  call: {
    name: 'longestRail',
    takes: { root: { type: 'tree', label: 'Pictures, level by level', min: 1, max: 1000, least: 1, upTo: 50000, most: 11 } },
    gives: 'int',
    valid: ({ root }) => (root[0] === null || widest(root) <= 1000000 ? undefined : 'A rail may cover at most 1,000,000 hooks.'),
  },
  examples: [
    { in: { root: [8, 6, 4, 1, null, null, 2, null, 7, 5, null, null, null, 3, 9] }, out: 6, why: 'In the fourth row only 7 and 5 hang. Between them are four empty hooks: two below the empty hook beside the 1, two below the one beside the 2. So this rail covers 6.' },
    { in: { root: [4, 2, 6, 1, 3, 5, 7] }, out: 4, why: 'All hooks are taken. The last row is the longest, with four pictures side by side.' },
    { in: { root: [9, 4, null, null, 7, 2] }, out: 1, why: 'Each row has a single picture, so each rail covers one hook. Empty hooks beside it do not count.' },
  ],
  limits: [
    { is: '1 to 50,000 pictures', so: 'They can hang in 50,000 rows, one below the other. Too deep for a recursion.' },
    { is: 'A rail covers at most 1,000,000 hooks', so: 'The answer fits into 32 bits. The number of all hooks in a deep row does not: row 100 has more than 10²⁹.', met: ({ root }) => widest(root) === 1000000 },
    { is: 'Numbers from 1 to 1,000', so: 'They only name the pictures and have no part in the answer.' },
  ],
  hints: [
    'Only the first and the last picture of a row matter. What do you need to know about these two to tell how many hooks lie between them?',
    'Give each hook of a row a number, counted from the left. If a picture hangs on hook `h`, which numbers do the two hooks below it have?',
    'The numbers double with every row and soon get too long. But only differences are asked for. At which hook could the counting begin anew in each row?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the pictures' }, row: { type: 'row', label: 'one row of hooks, a dot is an empty one', index: false } },
    *steps({ root: cells }) {
      const rows = rowsOf(cells).map((r) => r.map(([i]) => i))
      yield { say: 'Picture 8 hangs alone in the first row. Its rail covers 1 hook.', tree: { cells, tone: { now: rows[0] } }, row: { cells: [8], tone: { now: [0] }, span: { rail: [0, 0] } } }
      yield { say: 'In the second row 6 and 4 hang side by side: 2 hooks.', tree: { cells, tone: { now: rows[1] } }, row: { cells: [6, 4], tone: { now: [0, 1] }, span: { rail: [0, 1] } } }
      yield { say: 'Third row: the hooks between 1 and 2 are empty, but the rail runs over them. They count, so it covers 4.', tree: { cells, tone: { now: rows[2] } }, row: { cells: [1, '·', '·', 2], tone: { now: [0, 3] }, span: { rail: [0, 3] } } }
      yield { say: 'Fourth row: also below an empty hook there are two hooks. Between 7 and 5 that makes four, and the rail covers 6.', tree: { cells, tone: { now: rows[3] } }, row: { cells: ['·', 7, '·', '·', '·', '·', 5, '·'], tone: { now: [1, 6] }, span: { rail: [1, 6] } } }
      yield { say: 'The empty hooks outside of 7 and 5 do not count. A rail ends at the last picture.', tree: { cells, tone: { now: rows[3] } }, row: { cells: ['·', 7, '·', '·', '·', '·', 5, '·'], tone: { now: [1, 6], bad: [0, 7] }, span: { rail: [1, 6] } } }
      yield { say: 'Last row: 3 and 9, a rail of 2. The longest one covers 6 hooks, and that is the answer.', tree: { cells, tone: { good: rows[3] } }, row: { cells: [7, '·', '·', '·', '·', 5], tone: { good: range(0, 6) }, span: { rail: [0, 5, 'good'] } } }
    },
  },
  hidden: [
    { name: 'One picture', in: { root: [7] }, breaks: 'Code that measures from one picture to another one. Here a single one hangs on the wall, and its rail covers 1 hook.' },
    { name: 'Two pictures far apart', in: { root: [1, 2, 3, 4, null, null, 5] }, breaks: 'Counting the pictures of a row. The last row has only two, but they hang on its first and its last hook, and that makes 4.', catches: ['Counts the pictures of a row'] },
    { name: 'Nothing hangs in the middle', in: { root: [1, 2, 3, 4, null, null, 5, 6, null, null, 7] }, breaks: 'Noting empty hooks only below pictures. The four hooks in the middle of the last row hang below empty ones and get lost.', catches: ['Loses the hooks below empty hooks', 'Counts the pictures of a row'] },
    { name: 'Broad above, narrow below', in: { root: [1, 2, 3, 4, 5, 6, 7, null, null, 8] }, breaks: 'Measuring the last row only. It holds a single picture here, the row above it has four.', catches: ['Measures the last row only'] },
    { name: 'One below the other, to and fro', in: { root: [1, null, 2, 3, null, null, 4, 5] }, breaks: 'Counting all hooks of a row, 16 in the last one. Each row has one picture here, so no rail is longer than 1.', catches: ['Counts all hooks of a row'] },
    { name: 'Smallest and largest number', in: { root: [1, 1000, 1, null, 1, 1000] }, breaks: 'Taking the numbers on the pictures for places. They are 1 and 1,000 here and say nothing about the hooks.' },
    { name: 'A long way to the right', in: { root: [1, ...range(2, 61).flatMap((v) => [null, v]), 61, 62] }, breaks: 'Hook numbers that go on growing. After 59 steps to the right they have 18 digits, and the two last ones cannot be told apart any more.', catches: ['Never begins to count anew'] },
    { name: 'A long way, then a broad row', in: { root: [1, ...range(2, 71).flatMap((v) => [v % 3 ? v : null, v % 3 ? null : v]), 71, 72, 73, null, null, 74] }, breaks: 'Counting all hooks from the left edge of the wall. After 69 rows their numbers are far beyond 64 bits. The rail below them covers 4.', catches: ['Never begins to count anew'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Counting pictures instead of hooks, and hooks that are never counted anew. The rows are thousands of hooks long, with gaps of every kind.', catches: ['Counts the pictures of a row'] },
    { name: 'Largest size, 50,000 rows', size: 50000, make: (r, n) => ({ root: grow(n, 0, (row) => (row * 7 % 5 < 2 ? [null, row + 1] : [row + 1, null])) }), want: () => 1, breaks: 'A recursion that goes down picture by picture. 50,000 open calls are more than the stack holds.', catches: ['Counts all hooks of a row'] },
    { name: 'Largest size, far apart again and again', size: 50000, make: (r, n) => ({ root: again(n) }), want: () => 1000000, breaks: 'Writing down every empty hook. More than 1,200 times two pictures move apart until a million hooks lie between them.', catches: ['rows-with-gaps', 'Counts the pictures of a row'] },
  ],
  random(r, n = r.int(1, 11)) {
    if (n < 12) return { root: r.tree(n, 1, 99) }
    const first = []
    return { root: grow(n, [0, 0], ([row, hook]) => {
      first[row] ??= hook
      const here = 2 * (hook - first[row])
      let pair = [0, 1].map((side) => (r.chance(0.66) && here + side < 6000 ? [row + 1, here + side] : null))
      if (hook === first[row] && !pair[0] && !pair[1]) pair = [[row + 1, here], null]
      return pair
    }) }
  },
  worst: (n) => ({ root: grow(n, 0, () => [0, 0]) }),

  approaches: [
    {
      id: 'rows-with-gaps',
      name: 'Write down every row with its empty hooks',
      time: 'O(h · w)', space: 'O(w)', growth: false,
      cost: 'h is the number of rows, w the longest rail. Every hook under a rail is written down, also the empty ones. With a rail of a million hooks every few rows that is more than 2 billion.',
      idea: [
        'Do it as on the wall. Write a row as a list, with a mark for each empty hook. Then the length of the list is the length of the rail.',
        'The next row comes from this one: for a picture write down what hangs on its two hooks, for an empty hook two empty ones. Then cut off the empty hooks at both ends, because the rail does not reach that far.',
      ],
      right: 'Every hook stands for two hooks in the next row, in the same order from left to right. So the new list has all hooks below the old rail, and no picture can hang outside of it: its parent would have been outside too. After cutting, the list begins and ends with a picture, which is where the rail begins and ends.',
      use: 'When the rows are short, or when you want to draw the tree with its gaps.',
      views: { tree: { type: 'tree', label: 'the pictures' }, row: { type: 'row', label: 'this row, a dot is an empty hook', index: false } },
      *steps({ root: cells }) {
        const rows = rowsOf(cells)
        let longest = 0
        yield { at: 'begin', say: `The first row has one hook, and the ${cells[0]} hangs on it.`, vars: { longest }, tree: { cells, tone: { now: [0] } }, row: { cells: [cells[0]], tone: { now: [0] } } }
        for (const [n, row] of rows.entries()) {
          const wide = widthOf(row), better = wide > longest, drawn = rail(cells, row), done = rows.slice(0, n).flatMap((r) => r.map(([i]) => i)), here = row.map(([i]) => i)
          const look = { tree: { cells, tone: { kept: done, now: here } }, row: { cells: drawn.cells, tone: { now: drawn.pictures }, span: { rail: [0, drawn.cells.length - 1] } } }
          const empty = wide - row.length
          longest = Math.max(longest, wide)
          yield { at: 'measure', say: `Row ${n + 1}: ${row.length === 1 ? '1 picture' : `${row.length} pictures`}${empty ? ` and ${empty} empty in between` : ''}, so the rail covers ${hooks(wide)}. ${better ? 'The longest so far.' : `That is not more than ${longest}.`}`, vars: { longest }, ...look }
          yield { at: n + 1 < rows.length ? ['below', 'trim'] : 'below', say: n + 1 < rows.length ? `Below ${hooks(wide)} there are ${2 * wide}. Write them all down, then cut off the empty ones at both ends.` : `Nothing hangs on the ${2 * wide} hooks below, so the wall ends here.`, vars: { longest }, ...look }
        }
        yield { at: 'end', say: `The longest rail covers ${hooks(longest)}.`, vars: { longest }, tree: { cells, tone: { good: rows.find((r) => widthOf(r) === longest).map(([i]) => i) } } }
        return longest
      },
      code: {
        python: `
def longest_rail(root):
    row, longest = [root], 0                   #@ begin
    while row:
        longest = max(longest, len(row))       #@ measure
        below = []
        for picture in row:
            below.append(picture and picture.left)     #@ below
            below.append(picture and picture.right)    #@ below
        start, end = 0, len(below)
        while start < end and not below[start]:
            start += 1                         #@ trim
        while start < end and not below[end - 1]:
            end -= 1                           #@ trim
        row = below[start:end]                 #@ trim
    return longest                             #@ end
`,
        js: `
function longestRail(root) {
  let row = [root], longest = 0;                       //@ begin
  while (row.length > 0) {
    longest = Math.max(longest, row.length);           //@ measure
    const below = [];
    for (const picture of row) {
      below.push(picture ? picture.left : null);       //@ below
      below.push(picture ? picture.right : null);      //@ below
    }
    let start = 0, end = below.length;
    while (start < end && !below[start]) start++;      //@ trim
    while (start < end && !below[end - 1]) end--;      //@ trim
    row = below.slice(start, end);                     //@ trim
  }
  return longest;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRail(TreeNode root) {
    List<TreeNode> row = new ArrayList<>();
    row.add(root);                                                    //@ begin
    int longest = 0;
    while (!row.isEmpty()) {
      longest = Math.max(longest, row.size());                        //@ measure
      List<TreeNode> below = new ArrayList<>();
      for (TreeNode picture : row) {
        below.add(picture == null ? null : picture.left);             //@ below
        below.add(picture == null ? null : picture.right);            //@ below
      }
      int start = 0, end = below.size();
      while (start < end && below.get(start) == null) start++;        //@ trim
      while (start < end && below.get(end - 1) == null) end--;        //@ trim
      row = below.subList(start, end);                                //@ trim
    }
    return longest;                                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRail(TreeNode* root) {
  vector<TreeNode*> row = {root};                                     //@ begin
  int longest = 0;
  while (!row.empty()) {
    longest = max(longest, (int)row.size());                          //@ measure
    vector<TreeNode*> below;
    for (TreeNode* picture : row) {
      below.push_back(picture ? picture->left : nullptr);             //@ below
      below.push_back(picture ? picture->right : nullptr);            //@ below
    }
    int start = 0, end = below.size();
    while (start < end && !below[start]) start++;                     //@ trim
    while (start < end && !below[end - 1]) end--;                     //@ trim
    row.assign(below.begin() + start, below.begin() + end);           //@ trim
  }
  return longest;                                                     //@ end
}
`,
      },
    },
    {
      id: 'number-the-hooks',
      name: 'Number the hooks, in each row from 0',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every picture is looked at once and its number is worked out in one step. Empty hooks cost nothing, however many there are. Two rows are kept at a time.',
      idea: [
        'The empty hooks need not be written down. It is enough to know on which hook the first and the last picture of a row hang, because last minus first plus 1 is the length of the rail.',
        'If the hooks of a row are numbered from the left, hook `h` has the hooks `2 · h` and `2 · h + 1` below it: there are `h` hooks on its left, and they have two each.',
        'These numbers double in every row. But moving all numbers of a row by the same amount changes no difference. So let each row begin anew: the first picture hangs on hook 0, and no number gets larger than the rail is long.',
      ],
      right: 'The numbers say how many hooks lie to the left, and that rule holds from row to row wherever the counting begins. Taking the number of the first picture away from all pictures of the row moves their children by twice that amount, all of them alike. So every difference in every later row stays the same, and only differences make the answer.',
      use: 'The one to take. It also works for a tree that is one long chain.',
      views: { tree: { type: 'tree', label: 'the pictures, below: number of the hook' }, row: { type: 'row', label: 'this row, a dot is an empty hook', index: false } },
      *steps({ root: cells }) {
        const rows = rowsOf(cells), kids = kidsOf(cells), notes = {}
        let longest = 0
        yield { at: 'begin', say: `The ${cells[0]} hangs alone in the first row. Count from it: it is on hook 0.`, vars: { longest }, tree: { cells, tone: { now: [0] }, notes: { 0: 0 } }, row: { cells: [cells[0]], tone: { now: [0] } } }
        for (const [n, row] of rows.entries()) {
          const wide = widthOf(row), drawn = rail(cells, row), here = row.map(([i]) => i), done = rows.slice(0, n).flatMap((r) => r.map(([i]) => i)), last = cells[row.at(-1)[0]]
          for (const [i, hook] of row) notes[i] = hook
          const better = wide > longest
          longest = Math.max(longest, wide)
          const line = (tone) => ({ cells: drawn.cells, tone: { now: drawn.pictures }, span: { rail: [0, drawn.cells.length - 1, tone] } })
          yield { at: ['measure', ...(better ? ['longer'] : [])], say: `Row ${n + 1}: from hook 0 to ${row.length === 1 ? 'hook 0 itself' : `the ${last} on hook ${wide - 1}`}, so the rail covers ${hooks(wide)}. ${better ? 'The longest so far.' : 'Not longer than before.'}`, vars: { longest, last: wide - 1 }, tree: { cells, tone: { kept: done, now: here }, notes: { ...notes } }, row: line(better ? 'good' : 'now') }
          if (n + 1 === rows.length) break
          const raw = row.flatMap(([i, hook]) => kids[i].map((k, side) => [k, 2 * hook + side])).filter(([k]) => k !== null), first = raw[0][1], [i, hook] = row.at(-1), right = kids[i][1] !== null, k = kids[i][1] ?? kids[i][0]
          const one = k === null ? '' : `Below hook ${hook} are ${2 * hook} and ${2 * hook + 1}, so the ${cells[k]} hangs on ${2 * hook + (right ? 1 : 0)}. `
          yield { at: ['below', 'anew'], say: `${one}${first ? `The first one, ${cells[raw[0][0]]}, would be on ${first}. Call that 0 and take ${first} away from ${raw.length === 1 ? 'it' : 'all'}.` : `The first one, ${cells[raw[0][0]]}, is on 0 already.`}`, vars: { longest, first }, tree: { cells, tone: { kept: done.concat(here), pair: raw.map(([j]) => j) }, notes: { ...notes, ...Object.fromEntries(raw) } } }
        }
        yield { at: 'end', say: `No more rows. The longest rail covers ${hooks(longest)}.`, vars: { longest }, tree: { cells, tone: { good: rows.find((r) => widthOf(r) === longest).map(([i]) => i) }, notes: { ...notes } } }
        return longest
      },
      code: {
        python: `
def longest_rail(root):
    row, longest = [(root, 0)], 0                   #@ begin
    while row:
        last = row[-1][1]                           #@ measure
        if last + 1 > longest:                      #@ measure
            longest = last + 1                      #@ longer
        below = []
        for picture, hook in row:
            if picture.left:
                below.append((picture.left, 2 * hook))         #@ below
            if picture.right:
                below.append((picture.right, 2 * hook + 1))    #@ below
        first = below[0][1] if below else 0         #@ anew
        row = [(picture, hook - first) for picture, hook in below]    #@ anew
    return longest                                  #@ end
`,
        js: `
function longestRail(root) {
  let row = [root], hooks = [0], longest = 0;              //@ begin
  while (row.length > 0) {
    const last = hooks[hooks.length - 1];                  //@ measure
    if (last + 1 > longest) longest = last + 1;            //@ measure longer
    const below = [], next = [];
    row.forEach((picture, i) => {
      if (picture.left) {
        below.push(picture.left);                          //@ below
        next.push(2 * hooks[i]);                           //@ below
      }
      if (picture.right) {
        below.push(picture.right);                         //@ below
        next.push(2 * hooks[i] + 1);                       //@ below
      }
    });
    const first = next[0];                                 //@ anew
    hooks = next.map((hook) => hook - first);              //@ anew
    row = below;
  }
  return longest;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRail(TreeNode root) {
    List<TreeNode> row = new ArrayList<>();
    List<Integer> hooks = new ArrayList<>();
    row.add(root);                                         //@ begin
    hooks.add(0);                                          //@ begin
    int longest = 0;
    while (!row.isEmpty()) {
      int last = hooks.get(hooks.size() - 1);              //@ measure
      if (last + 1 > longest) longest = last + 1;          //@ measure longer
      List<TreeNode> below = new ArrayList<>();
      List<Integer> next = new ArrayList<>();
      for (int i = 0; i < row.size(); i++) {
        TreeNode picture = row.get(i);
        if (picture.left != null) {
          below.add(picture.left);                         //@ below
          next.add(2 * hooks.get(i));                      //@ below
        }
        if (picture.right != null) {
          below.add(picture.right);                        //@ below
          next.add(2 * hooks.get(i) + 1);                  //@ below
        }
      }
      int first = next.isEmpty() ? 0 : next.get(0);        //@ anew
      next.replaceAll(hook -> hook - first);               //@ anew
      row = below;
      hooks = next;
    }
    return longest;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestRail(TreeNode* root) {
  vector<TreeNode*> row = {root};                          //@ begin
  vector<int> hooks = {0};                                 //@ begin
  int longest = 0;
  while (!row.empty()) {
    int last = hooks.back();                               //@ measure
    if (last + 1 > longest) longest = last + 1;            //@ measure longer
    vector<TreeNode*> below;
    vector<int> next;
    for (size_t i = 0; i < row.size(); i++) {
      if (row[i]->left) {
        below.push_back(row[i]->left);                     //@ below
        next.push_back(2 * hooks[i]);                      //@ below
      }
      if (row[i]->right) {
        below.push_back(row[i]->right);                    //@ below
        next.push_back(2 * hooks[i] + 1);                  //@ below
      }
    }
    int first = next.empty() ? 0 : next[0];                //@ anew
    for (int& hook : next) hook -= first;                  //@ anew
    row = below;
    hooks = next;
  }
  return longest;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the pictures of a row',
      js: `
function longestRail(root) {
  let row = [root], longest = 0;
  while (row.length) {
    longest = Math.max(longest, row.length);
    row = row.flatMap((p) => [p.left, p.right]).filter((p) => p);
  }
  return longest;
}
`,
    },
    {
      name: 'Loses the hooks below empty hooks',
      js: `
function longestRail(root) {
  let row = [root], longest = 0;
  while (row.length) {
    let start = 0, end = row.length;
    while (start < end && !row[start]) start++;
    while (start < end && !row[end - 1]) end--;
    longest = Math.max(longest, end - start);
    row = row.slice(start, end).filter((p) => p).flatMap((p) => [p.left, p.right]);
  }
  return longest;
}
`,
    },
    {
      name: 'Never begins to count anew',
      js: `
function longestRail(root) {
  let row = [[root, 0]], longest = 0;
  while (row.length) {
    longest = Math.max(longest, row.at(-1)[1] - row[0][1] + 1);
    row = row.flatMap(([p, hook]) => [[p.left, 2 * hook], [p.right, 2 * hook + 1]]).filter(([p]) => p);
  }
  return longest;
}
`,
    },
    {
      name: 'Counts all hooks of a row',
      js: `
function longestRail(root) {
  let row = [root], all = 1;
  while (true) {
    row = row.flatMap((p) => [p.left, p.right]).filter((p) => p);
    if (!row.length) return all;
    all *= 2;
  }
}
`,
    },
    {
      name: 'Measures the last row only',
      js: `
function longestRail(root) {
  let row = [[root, 0]], rail = 1;
  while (row.length) {
    const first = row[0][1];
    rail = row.at(-1)[1] - first + 1;
    row = row.flatMap(([p, hook]) => [[p.left, 2 * (hook - first)], [p.right, 2 * (hook - first) + 1]]).filter(([p]) => p);
  }
  return rail;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting nodes instead of places', text: 'The size of the queue says how many nodes a level has. The gaps between them are not in the queue, so they have to come from somewhere else: from the numbers of the places.', wrong: 'Counts the pictures of a row', shows: { root: [1, 2, 3, 4, null, null, 5] } },
    { title: 'Forgetting gaps below gaps', text: 'If you put an empty mark into the queue for a missing child, you also need two marks below that mark. Or else a whole missing branch is as wide as one missing node.', wrong: 'Loses the hooks below empty hooks', shows: { root: [1, 2, 3, 4, null, null, 5, 6, null, null, 7] } },
    { title: 'Letting the numbers grow', text: 'With `2 · h + 1` the numbers pass 32 bits after 31 steps to the right. In JavaScript they lose their last digits after 53, without any error. Python counts on, but with numbers of thousands of digits. Begin each level anew.' },
    { title: 'Believing that the lowest level is the widest', text: 'In a full tree it is. In any other one a broad level can stand above a narrow one, so compare all of them.', wrong: 'Measures the last row only', shows: { root: [1, 2, 3, 4, 5, 6, 7, null, null, 8] } },
  ],
  questions: [
    { q: 'Is the width of a tree not the number of nodes on a level?', a: 'Both are called width. Counting nodes needs no numbers, the size of the queue is enough. Here the gaps between the first and the last node count as well, so the places have to be known.' },
    { q: 'Where does 2 · h + 1 come from?', a: 'A level has `h` places to the left of place `h`, and each of them has two places below it. So `2 · h` places lie to the left of its left child, and one more to the left of its right child. A heap in an array uses the same rule.' },
    { q: 'How large can a number get when each level starts at 0?', a: 'Never more than one below the width of its level. Before the first number is taken away it can be about twice the width of the level above. With widths up to a million that fits into 32 bits without trouble.' },
    { q: 'Can it be done with a walk in depth?', a: 'Yes. Walk left before right and remember for each depth the number of the first node you meet there. That is the leftmost one, and each later node of this depth is measured from it. For deep trees you need a stack of your own.' },
  ],
  related: ['is-this-list-a-heap', 'largest-value-on-every-level', 'level-order-of-a-tree', 'columns-of-a-tree'],
}
