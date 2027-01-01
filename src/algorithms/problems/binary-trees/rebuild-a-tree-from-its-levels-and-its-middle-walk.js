const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// Both notes of a tree of this shape. `names` gives the numbers, level by level.
function notes(cells, names) {
  const kids = kidsOf(cells), name = [], across = [], open = []
  let k = 0, i = 0
  cells.forEach((v, j) => { if (v !== null) name[j] = names[k++] })
  while (i !== null || open.length) {
    while (i !== null) { open.push(i); i = kids[i][0] }
    const top = open.pop()
    across.push(name[top])
    i = kids[top][1]
  }
  return { rows: names.slice(0, k), across }
}
// The kids of each plate, counted along the rows. null if no tree gives these two notes.
function hung(rows, across) {
  const place = new Map(across.map((v, i) => [v, i])), kids = [], start = [0], end = [across.length]
  let k = 0
  for (const [i, v] of rows.entries()) {
    while (k < start.length && start[k] === end[k]) k++
    const at = place.get(v)
    if (k === start.length || at < start[k] || at >= end[k]) return null
    if (k) kids[(k - 1) >> 1][(k - 1) % 2] = i
    kids.push([null, null])
    start.push(start[k], at + 1)
    end.push(at, end[k])
    k++
  }
  return kids
}
function listed(values, kids) {
  const out = [], waiting = [0]
  for (const i of waiting) { out.push(i === null ? null : values[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
// One plate below the other, side(i) says whether plate i hangs on the right.
const line = (n, side) => { const out = [0]; for (let i = 1; i < n; i++) out.push(...(side(i) ? [null, 0] : i < n - 1 ? [0, null] : [0])); return out }

export default {
  rank: 12022,
  title: 'Rebuild a tree from its levels and its middle walk',
  known: ['Cartesian tree', 'inorder traversal'],
  also: ['construct binary tree from inorder and level order traversal', 'build a tree from level order', 'levelorder and inorder'],
  level: 'hard',
  sections: ['hashing', 'stacks-and-queues'],
  parts: { 'binary-trees': 'flatten-and-rebuild' },
  tags: ['tree', 'hash map', 'queue', 'stack'],
  topics: ['trees', 'hash-tables', 'queues'],
  about: 'A wind chime lies in a box. One note names its plates row by row, one from left to right. Hang it up again.',

  task: [
    'A wind chime of glass plates was taken down for the winter. From each plate hung at most two others, one on the left and one on the right. Everything that hung on the left of a plate was farther left than the plate itself, and everything on its right was farther right. Every plate has a number of its own.',
    'Somebody made two notes before. `rows` names the plates row by row, from the top down and each row from left to right. `across` names all plates from left to right, no matter how high they hung.',
    'Build the chime again as a binary tree and return its root, the uppermost plate. Both notes come from the same chime, and only one tree fits them.',
  ],
  call: {
    name: 'hangUp',
    takes: {
      rows: { type: 'int[]', label: 'Plates row by row', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      across: { type: 'int[]', label: 'Plates from left to right', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'tree',
    valid({ rows, across }) {
      if (rows.length !== across.length) return 'Both notes need the same number of plates.'
      const there = new Set(rows)
      if (there.size < rows.length || new Set(across).size < rows.length) return 'Each plate has a number of its own, so none comes twice in a note.'
      if (across.some((x) => !there.has(x))) return 'Both notes have to name the same plates.'
      return hung(rows, across) ? undefined : 'No chime gives these two notes.'
    },
  },
  examples: [
    { in: { rows: [8, 3, 11, 5, 2, 6], across: [3, 5, 8, 2, 6, 11] }, out: [8, 3, 11, null, 5, 2, null, null, null, null, 6], why: '8 is at the top. 3 and 5 hang farther left, 2, 6 and 11 farther right. The second row is 3 and 11, the third 5 and 2, and 6 hangs at the bottom.' },
    { in: { rows: [4, 9], across: [9, 4] }, out: [4, 9], why: 'The 9 hangs below the 4 and farther left.' },
    { in: { rows: [1, 2, 3], across: [1, 3, 2] }, out: [1, null, 2, 3], why: 'Nothing is farther left than 1. So 2 hangs on its right, and 3 hangs between them, on the left of 2.' },
  ],
  limits: [
    { is: '1 to 100,000 plates', so: 'Looking for a plate by running along `across` takes up to 100,000 steps each time, 5 billion in all. Note the places once.' },
    { is: 'Up to 100,000 rows', so: 'There may be a single plate in every row. Whoever sorts all remaining plates into left and right at each one then needs billions of steps.', met: ({ rows, across }) => { const kids = rows.length === 100000 && hung(rows, across); return kids && kids.every(([a, b]) => a === null || b === null) } },
    { is: 'Numbers from 0 to 1,000,000,000, none twice', so: 'They are names and say nothing about where a plate hangs. Use a hash map to go from a number to its place.' },
  ],
  hints: [
    'One plate is known at once: the first one in `rows`. What does its place in `across` tell you about all the others?',
    'Each plate that hangs cuts a stretch of `across` into two shorter ones. What do you know about the plate that hangs highest in such a stretch?',
    'The stretches wait in the order in which they were cut. Compare this order with the order of the plates in `rows`. What about stretches in which nothing is left?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the chime' }, rows: { type: 'row', label: 'rows' }, across: { type: 'row', label: 'across' } },
    *steps({ rows, across }) {
      const kids = hung(rows, across), places = (list) => list.map((v) => across.indexOf(v))
      const draw = (say, tone = {}) => ({ say, tree: { cells: rows, kids, root: 0, tone }, rows: { cells: rows, tone }, across: { cells: across, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, places(list.map((i) => rows[i]))])) } })
      yield draw('This chime hung there. You do not get to see it, only the two notes below.')
      yield draw('The first note goes row by row: 8, then 3 and 11, then 5 and 2, and 6 at the bottom.', { now: [0], pair: [1, 2], good: [3, 4], kept: [5] })
      yield draw('The second note goes from left to right. Every plate has a column of its own, and 3 is the first.', { now: [1] })
      yield draw('Left of 8 hang 3 and 5, right of it 2, 6 and 11. That holds for every plate and all below it.', { now: [0], good: [1, 3], pair: [2, 4, 5] })
      yield draw('11 comes right after 3 in the first note, but it hangs below 8. The neighbour in a note can be far away.', { now: [1], bad: [2] })
    },
  },
  hidden: [
    { name: 'A single plate', in: { rows: [0], across: [0] }, breaks: 'Code that expects something on the left or right of the first plate.' },
    { name: 'Three to the right', in: { rows: [7, 5, 6], across: [7, 5, 6] }, breaks: 'Giving every plate one on the left first. Here the left side is empty every time.', catches: ['Always hangs two plates', 'Gives a plate to an empty stretch'] },
    { name: 'Smaller numbers on the right', in: { rows: [2, 9, 1], across: [9, 2, 1] }, breaks: 'Comparing the numbers. 9 hangs on the left of 2, and 1 on the right.', catches: ['Hangs smaller numbers on the left'] },
    { name: 'One side longer than the other', in: { rows: [10, 20, 30, 40, 50], across: [40, 20, 50, 10, 30] }, breaks: 'Taking the plates after the first one as its whole left side. Behind 10 and 20 comes 30, and that hangs on the right.', catches: ['Reads the rows as branch after branch'] },
    { name: 'A gap in the middle of a row', in: { rows: [1, 4, 6, 3, 8, 5], across: [3, 4, 1, 6, 8, 5] }, breaks: 'Filling each row without a gap. 4 has nothing on its right and 6 nothing on its left.', catches: ['Always hangs two plates', 'Gives a plate to an empty stretch'] },
    { name: 'Full rows', in: { rows: [13, 2, 7, 12, 1, 9, 4], across: [12, 2, 1, 13, 9, 7, 4] }, breaks: 'Reading the first note as if the left side were finished before the right one begins.', catches: ['Reads the rows as branch after branch', 'Hangs smaller numbers on the left'] },
    { name: 'Smallest and largest number', in: { rows: [500000000, 1000000000, 0], across: [1000000000, 500000000, 0] }, breaks: 'Taking the numbers for places in an array, or for an order. The largest one hangs farthest left.', catches: ['Hangs smaller numbers on the left'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching the place of every plate anew in `across`. That alone is billions of steps.', catches: ['Reads the rows as branch after branch', 'Gives a plate to an empty stretch'] },
    { name: 'Largest size, every row full', size: 100000, make: (r, n) => notes(range(0, n), r.shuffle(range(0, n))), breaks: 'Small mistakes with the borders of a stretch. The last rows come from tens of thousands of short ones.', catches: ['Hangs smaller numbers on the left'] },
    { name: 'Largest size, one plate in each row', size: 100000, make: (r, n) => notes(line(n, () => r.chance(0.5)), r.shuffle(range(0, n))), breaks: 'Going through all plates that are left again at each plate. It is 100,000 rows deep, which is too much for a recursion as well.', catches: ['two-heaps', 'Always hangs two plates'] },
    { name: 'Largest size, always to the left', size: 100000, make: (r, n) => notes(line(n, () => false), r.shuffle(range(0, n))), breaks: 'Copying the left side of every plate into a new list. The first one has 99,999 entries, the next one 99,998.', catches: ['two-heaps', 'Hangs smaller numbers on the left'] },
  ],
  random(r, n = r.int(1, 8)) {
    return notes(r.tree(n, 1, 1), n > 8 ? r.shuffle(range(0, n)) : r.shuffle(range(0, 20)).slice(0, n))
  },
  worst: (n) => notes(line(n, (i) => i % 2), range(0, n)),

  approaches: [
    {
      id: 'two-heaps',
      name: 'Sort the plates into left and right',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'h is the number of rows. Every plate is sorted once for each plate above it. In a chime with 17 full rows that is quick, in one with a single plate in each row it takes about 5 billion steps.',
      idea: [
        'The first number in `rows` is the uppermost plate. Its place in `across` cuts all others into two heaps: those before it hang on the left, those behind it on the right.',
        'Go through `rows` while you sort, so that both heaps keep this order. Then the first plate of a heap is the one that hangs highest in it, and it hangs directly below. After that each heap is a smaller chime, and you do the same with it.',
      ],
      right: 'All plates of one side lie on one side in `across`, so no plate gets into the wrong heap. Leaving out plates does not change the order of the others. So each heap is again the first note of a smaller chime: its first plate has all the others of the heap below it, since the only plate above all of them stands in the highest row.',
      use: 'To see how the two notes work together, and for chimes with few rows. It needs no borders and no counting.',
      views: { tree: { type: 'tree', label: 'hung up so far' }, rows: { type: 'row', label: 'rows, the heap in colour' }, across: { type: 'row', label: 'across' } },
      *steps({ rows, across }) {
        const kids = rows.map(() => [null, null]), pile = [[0, range(0, rows.length)]], done = [], place = (i) => across.indexOf(rows[i])
        const draw = (at, say, tone, inTree) => ({ at, say, vars: {}, tree: { cells: rows, kids: kids.map((k) => [...k]), root: 0, tone: inTree ?? { now: tone.now, kept: done.filter((i) => !tone.now?.includes(i)) } }, rows: { cells: rows, tone }, across: { cells: across, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map(place)])) } })
        yield draw(['note', 'top'], `Note the place of each plate in across. ${rows[0]} comes first in rows, so it hangs at the top.`, { now: [0] })
        while (pile.length) {
          const [i, heap] = pile.pop(), left = heap.filter((x) => place(x) < place(i)), right = heap.filter((x) => place(x) > place(i))
          if (left.length) { kids[i][0] = left[0]; pile.push([left[0], left]) }
          if (right.length) { kids[i][1] = right[0]; pile.push([right[0], right]) }
          const gone = range(0, rows.length).filter((x) => !heap.includes(x)), say = (list) => list.map((x) => rows[x]).join(' ')
          yield draw(['take', ...(left.length || right.length ? ['sort'] : []), ...(left.length ? ['left'] : []), ...(right.length ? ['right'] : [])], heap.length === 1 ? `The heap of ${rows[i]} has no other plate. Nothing hangs below it.` : `Sort the heap of ${rows[i]}. ${left.length ? `Farther left: ${say(left)}, so ${rows[left[0]]} hangs there.` : 'Nothing is farther left.'} ${right.length ? `Farther right: ${say(right)}, so ${rows[right[0]]} hangs there.` : 'Nothing is farther right.'}`, { now: [i], good: left, pair: right, gone })
          done.push(i)
        }
        yield draw('end', 'No heap is left, and every plate hangs in its place.', {}, { good: range(0, rows.length) })
        return listed(rows, kids)
      },
      code: {
        python: `
def hang_up(rows, across):
    place = {number: i for i, number in enumerate(across)}   #@ note
    root = TreeNode(rows[0])                                 #@ top
    pile = [(root, rows)]
    while pile:
        plate, heap = pile.pop()                             #@ take
        at = place[plate.value]
        left = [x for x in heap if place[x] < at]            #@ sort
        right = [x for x in heap if place[x] > at]           #@ sort
        if left:
            plate.left = TreeNode(left[0])                   #@ left
            pile.append((plate.left, left))                  #@ left
        if right:
            plate.right = TreeNode(right[0])                 #@ right
            pile.append((plate.right, right))                #@ right
    return root                                              #@ end
`,
        js: `
function hangUp(rows, across) {
  const place = new Map(across.map((number, i) => [number, i])); //@ note
  const root = new TreeNode(rows[0]);                        //@ top
  const pile = [[root, rows]];
  while (pile.length > 0) {
    const [plate, heap] = pile.pop();                        //@ take
    const at = place.get(plate.value);
    const left = heap.filter((x) => place.get(x) < at);      //@ sort
    const right = heap.filter((x) => place.get(x) > at);     //@ sort
    if (left.length > 0) {
      plate.left = new TreeNode(left[0]);                    //@ left
      pile.push([plate.left, left]);                         //@ left
    }
    if (right.length > 0) {
      plate.right = new TreeNode(right[0]);                  //@ right
      pile.push([plate.right, right]);                       //@ right
    }
  }
  return root;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode hangUp(int[] rows, int[] across) {
    Map<Integer, Integer> place = new HashMap<>();
    for (int i = 0; i < across.length; i++) place.put(across[i], i); //@ note
    TreeNode root = new TreeNode(rows[0]);                   //@ top
    List<Integer> all = new ArrayList<>();
    for (int number : rows) all.add(number);
    Deque<TreeNode> plates = new ArrayDeque<>(List.of(root));
    Deque<List<Integer>> heaps = new ArrayDeque<>();
    heaps.push(all);
    while (!plates.isEmpty()) {
      TreeNode plate = plates.pop();                         //@ take
      int at = place.get(plate.value);
      List<Integer> left = new ArrayList<>(), right = new ArrayList<>();
      for (int x : heaps.pop()) {
        if (place.get(x) < at) left.add(x);                  //@ sort
        if (place.get(x) > at) right.add(x);                 //@ sort
      }
      if (!left.isEmpty()) {
        plate.left = new TreeNode(left.get(0));              //@ left
        plates.push(plate.left);                             //@ left
        heaps.push(left);                                    //@ left
      }
      if (!right.isEmpty()) {
        plate.right = new TreeNode(right.get(0));            //@ right
        plates.push(plate.right);                            //@ right
        heaps.push(right);                                   //@ right
      }
    }
    return root;                                             //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

TreeNode* hangUp(vector<int>& rows, vector<int>& across) {
  unordered_map<int, int> place;
  for (int i = 0; i < (int)across.size(); i++) place[across[i]] = i; //@ note
  TreeNode* root = new TreeNode(rows[0]);                    //@ top
  vector<pair<TreeNode*, vector<int>>> pile = {{root, rows}};
  while (!pile.empty()) {
    auto [plate, heap] = move(pile.back());                  //@ take
    pile.pop_back();
    int at = place[plate->value];
    vector<int> left, right;
    for (int x : heap) {
      if (place[x] < at) left.push_back(x);                  //@ sort
      if (place[x] > at) right.push_back(x);                 //@ sort
    }
    if (!left.empty()) {
      plate->left = new TreeNode(left[0]);                   //@ left
      pile.push_back({plate->left, move(left)});             //@ left
    }
    if (!right.empty()) {
      plate->right = new TreeNode(right[0]);                 //@ right
      pile.push_back({plate->right, move(right)});           //@ right
    }
  }
  return root;                                               //@ end
}
`,
      },
    },
    {
      id: 'right-edge',
      name: 'Hang the plates from left to right',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each plate is put on the edge once and taken off at most once. So all rounds of the inner loop together are fewer than n, also if a single plate takes off thousands.',
      idea: [
        'Now go through the other note, `across`, and add one plate after the other at the right end. Of two neighbours the one that comes earlier in `rows` hangs higher.',
        'Keep the **right edge** of what hangs so far: the top plate, the one on its right, and so on. A new plate is farther right than all others. Take off the plates at the lower end of the edge that come later in `rows`. They hang lower than the new one, so they become its left side, and it takes their place on the right of the last plate that stays.',
      ],
      right: 'Two plates always hang below a common one, or one hangs below the other, and this uppermost plate lies between them in `across`. So in any stretch of `across` the plate that comes first in `rows` has all the others of the stretch below it. For the plates read so far the edge is kept such that this holds, and after the last one the whole chime has just this shape.',
      use: 'When one list gives the order from left to right and another one who is above whom. The same code builds a tree with the smallest value on top from a plain list.',
      views: { tree: { type: 'tree', label: 'hung up so far' }, across: { type: 'row', label: 'across' }, edge: { type: 'stack', label: 'right edge' } },
      *steps({ rows, across }) {
        const turn = across.map((v) => rows.indexOf(v)), kids = across.map(() => [null, null]), edge = [], seen = []
        const draw = (at, say, vars, tone, row) => ({ at, say, vars, tree: { cells: across, kids: kids.map((k) => [...k]), root: edge.length ? edge[0] : null, tone }, across: { cells: across, tone: row }, edge: { cells: edge.map((i) => across[i]), tone: { now: edge.length ? [edge.length - 1] : [] } } })
        yield draw('note', `Note for each plate when it comes in rows: ${rows.slice(0, 3).map((v, i) => `${v} is number ${i}`).join(', ')}${rows.length > 3 ? ' and so on' : ''}, counted from 0.`, {}, {}, {})
        for (const [i, number] of across.entries()) {
          const off = []
          while (edge.length && turn[edge.at(-1)] > turn[i]) { off.push(edge.pop()); kids[i][0] = off.at(-1) }
          const up = edge.at(-1)
          if (up !== undefined) kids[up][1] = i
          edge.push(i)
          yield draw([...(off.length ? ['lower'] : []), ...(up === undefined ? [] : ['right']), 'push'], `${off.length ? `${and(off.map((x) => across[x]))} ${off.length === 1 ? 'comes' : 'come'} later in rows than ${number}, so ${off.length === 1 ? 'it goes' : 'they go'} to the left of it.` : up === undefined ? `${number} is farthest left and begins the edge.` : `${across[up]} comes earlier in rows and stays.`}${up === undefined ? '' : ` ${number} hangs on the right of ${across[up]}.`}`, { number }, { now: [i], good: off, kept: seen.filter((x) => !off.includes(x)) }, { now: [i], good: off, kept: seen.filter((x) => !off.includes(x)) })
          seen.push(i)
        }
        yield draw('end', `All plates hang. The first one of the edge, ${across[edge[0]]}, is the uppermost plate.`, {}, { good: range(0, across.length) }, { good: [edge[0]] })
        const out = [], waiting = [edge[0]]
        for (const i of waiting) { out.push(i === null ? null : across[i]); if (i !== null) waiting.push(...kids[i]) }
        while (out.at(-1) === null) out.pop()
        return out
      },
      code: {
        python: `
def hang_up(rows, across):
    turn = {number: i for i, number in enumerate(rows)}      #@ note
    edge = []
    for number in across:
        plate = TreeNode(number)
        while edge and turn[edge[-1].value] > turn[number]:
            plate.left = edge.pop()                          #@ lower
        if edge:
            edge[-1].right = plate                           #@ right
        edge.append(plate)                                   #@ push
    return edge[0]                                           #@ end
`,
        js: `
function hangUp(rows, across) {
  const turn = new Map(rows.map((number, i) => [number, i])); //@ note
  const edge = [];
  for (const number of across) {
    const plate = new TreeNode(number);
    while (edge.length > 0 && turn.get(edge[edge.length - 1].value) > turn.get(number)) {
      plate.left = edge.pop();                               //@ lower
    }
    if (edge.length > 0) {
      edge[edge.length - 1].right = plate;                   //@ right
    }
    edge.push(plate);                                        //@ push
  }
  return edge[0];                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode hangUp(int[] rows, int[] across) {
    Map<Integer, Integer> turn = new HashMap<>();
    for (int i = 0; i < rows.length; i++) turn.put(rows[i], i); //@ note
    Deque<TreeNode> edge = new ArrayDeque<>();
    for (int number : across) {
      TreeNode plate = new TreeNode(number);
      while (!edge.isEmpty() && turn.get(edge.peekLast().value) > turn.get(number)) {
        plate.left = edge.pollLast();                        //@ lower
      }
      if (!edge.isEmpty()) {
        edge.peekLast().right = plate;                       //@ right
      }
      edge.addLast(plate);                                   //@ push
    }
    return edge.peekFirst();                                 //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

TreeNode* hangUp(vector<int>& rows, vector<int>& across) {
  unordered_map<int, int> turn;
  for (int i = 0; i < (int)rows.size(); i++) turn[rows[i]] = i; //@ note
  vector<TreeNode*> edge;
  for (int number : across) {
    TreeNode* plate = new TreeNode(number);
    while (!edge.empty() && turn[edge.back()->value] > turn[number]) {
      plate->left = edge.back();                             //@ lower
      edge.pop_back();                                       //@ lower
    }
    if (!edge.empty()) {
      edge.back()->right = plate;                            //@ right
    }
    edge.push_back(plate);                                   //@ push
  }
  return edge[0];                                            //@ end
}
`,
      },
    },
    {
      id: 'open-stretches',
      name: 'Give each open stretch its first plate',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each plate takes one stretch and leaves two. So there are 2n + 1 stretches at the most, and each is looked at once. Nothing is copied, a stretch is only its start and its end.',
      idea: [
        'Before the first plate hangs, all of `across` is one open stretch. A plate that is hung cuts its stretch in two: the part before it is for its left side, the part behind it for its right side. Both parts go to the end of a queue.',
        'Now look at the order. **The stretches wait row by row and from left to right, and `rows` names the plates in the same order.** So the next plate always belongs to the first stretch in the queue that is not empty. There is nothing to search and nothing to sort out.',
      ],
      right: 'In every stretch hangs exactly one plate above the others, directly below the one that made the cut, and an empty stretch is a gap. The queue begins with the top row. If it holds the places of one row from left to right, then each of them adds its two places of the next row behind them, again from left to right. That is the order of `rows`, so place and plate fit each time.',
      use: 'For every task in which a tree is given level by level and the places below a node are known. It is also the way to read the lists of these examples.',
      views: { tree: { type: 'tree', label: 'hung up so far' }, rows: { type: 'row', label: 'rows' }, across: { type: 'row', label: 'across' }, open: { type: 'queue', label: 'open stretches' } },
      *steps({ rows, across }) {
        const kids = [], start = [0], end = [across.length], spot = rows.map((v) => across.indexOf(v)), name = (k) => (start[k] === end[k] ? 'empty' : across.slice(start[k], end[k]).join(' '))
        let k = 0
        const draw = (at, say, vars, tree, row, line) => ({ at, say, vars, tree: { cells: rows, kids: kids.map((x) => [...x]), root: kids.length ? 0 : null, tone: tree }, rows: { cells: rows, tone: row }, across: { cells: across, tone: line }, open: { cells: range(k, start.length).map(name) } })
        yield draw(['note', 'open'], 'Note the place of each plate. At the beginning all of across is one open stretch.', {}, {}, {}, { pair: range(0, across.length) })
        for (const [i, number] of rows.entries()) {
          const from = k
          while (start[k] === end[k]) k++
          const at = spot[i], above = (k - 1) >> 1, side = (k - 1) % 2, s = start[k], e = end[k], skipped = k - from
          if (k) kids[above][side] = i
          kids.push([null, null])
          start.push(s, at + 1)
          end.push(at, e)
          k++
          const both = e - s === 1 ? 'Nothing is left of this stretch.' : `It leaves ${name(start.length - 2) === 'empty' ? 'nothing' : name(start.length - 2)} on the left and ${name(start.length - 1) === 'empty' ? 'nothing' : name(start.length - 1)} on the right.`
          yield draw([...(skipped ? ['skip'] : []), 'take', ...(i ? [side ? 'right' : 'left'] : []), 'cut'], `${i ? `${skipped ? `Skip ${skipped === 1 ? 'the empty stretch' : `${skipped} empty stretches`}. ` : ''}${number} goes to the ${side ? 'right' : 'left'} of ${rows[above]}.` : `${number} hangs at the top.`} ${both}`, { at }, { now: [i], ...(i ? { good: [above] } : {}), kept: range(0, i).filter((x) => x !== above) }, { now: [i], kept: range(0, i) }, { now: [at], pair: range(s, e).filter((x) => x !== at), kept: rows.slice(0, i).map((v) => across.indexOf(v)) })
        }
        yield draw('end', `The first note is used up, and so all stretches are empty. ${rows[0]} is the root.`, {}, { good: range(0, rows.length) }, {}, {})
        return listed(rows, kids)
      },
      code: {
        python: `
def hang_up(rows, across):
    place = {number: i for i, number in enumerate(across)}   #@ note
    # stretches 2i + 1 and 2i + 2 lie to the left and right of plate i
    start, end = [0], [len(across)]                          #@ open
    plates, k = [], 0
    for number in rows:
        while start[k] == end[k]:
            k += 1                                           #@ skip
        plate, at = TreeNode(number), place[number]          #@ take
        if k % 2 == 1:
            plates[(k - 1) // 2].left = plate                #@ left
        elif k > 0:
            plates[(k - 1) // 2].right = plate               #@ right
        plates.append(plate)
        start += [start[k], at + 1]                          #@ cut
        end += [at, end[k]]                                  #@ cut
        k += 1
    return plates[0]                                         #@ end
`,
        js: `
function hangUp(rows, across) {
  const place = new Map(across.map((number, i) => [number, i])); //@ note
  // stretches 2i + 1 and 2i + 2 lie to the left and right of plate i
  const start = [0], end = [across.length], plates = [];     //@ open
  let k = 0;
  for (const number of rows) {
    while (start[k] === end[k]) k++;                         //@ skip
    const plate = new TreeNode(number), at = place.get(number); //@ take
    if (k % 2 === 1) {
      plates[(k - 1) >> 1].left = plate;                     //@ left
    } else if (k > 0) {
      plates[(k - 1) >> 1].right = plate;                    //@ right
    }
    plates.push(plate);
    start.push(start[k], at + 1);                            //@ cut
    end.push(at, end[k]);                                    //@ cut
    k++;
  }
  return plates[0];                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode hangUp(int[] rows, int[] across) {
    int n = rows.length, k = 0;
    Map<Integer, Integer> place = new HashMap<>();
    for (int i = 0; i < n; i++) place.put(across[i], i);     //@ note
    // stretches 2i + 1 and 2i + 2 lie to the left and right of plate i
    int[] start = new int[2 * n + 1], end = new int[2 * n + 1];
    TreeNode[] plates = new TreeNode[n];
    end[0] = n;                                              //@ open
    for (int i = 0; i < n; i++) {
      while (start[k] == end[k]) k++;                        //@ skip
      int at = place.get(rows[i]);                           //@ take
      plates[i] = new TreeNode(rows[i]);                     //@ take
      if (k % 2 == 1) {
        plates[(k - 1) / 2].left = plates[i];                //@ left
      } else if (k > 0) {
        plates[(k - 1) / 2].right = plates[i];               //@ right
      }
      start[2 * i + 1] = start[k];                           //@ cut
      end[2 * i + 1] = at;                                   //@ cut
      start[2 * i + 2] = at + 1;                             //@ cut
      end[2 * i + 2] = end[k];                               //@ cut
      k++;
    }
    return plates[0];                                        //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

TreeNode* hangUp(vector<int>& rows, vector<int>& across) {
  int n = rows.size(), k = 0;
  unordered_map<int, int> place;
  for (int i = 0; i < n; i++) place[across[i]] = i;          //@ note
  // stretches 2i + 1 and 2i + 2 lie to the left and right of plate i
  vector<int> start(2 * n + 1), end(2 * n + 1);
  vector<TreeNode*> plates(n);
  end[0] = n;                                                //@ open
  for (int i = 0; i < n; i++) {
    while (start[k] == end[k]) k++;                          //@ skip
    int at = place[rows[i]];                                 //@ take
    plates[i] = new TreeNode(rows[i]);                       //@ take
    if (k % 2 == 1) {
      plates[(k - 1) / 2]->left = plates[i];                 //@ left
    } else if (k > 0) {
      plates[(k - 1) / 2]->right = plates[i];                //@ right
    }
    start[2 * i + 1] = start[k];                             //@ cut
    end[2 * i + 1] = at;                                     //@ cut
    start[2 * i + 2] = at + 1;                               //@ cut
    end[2 * i + 2] = end[k];                                 //@ cut
    k++;
  }
  return plates[0];                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Reads the rows as branch after branch',
      js: `
function hangUp(rows, across) {
  const place = new Map(across.map((number, i) => [number, i])), root = new TreeNode(rows[0]);
  const pile = [[root, 0, 0, across.length]];
  while (pile.length) {
    const [plate, first, start, end] = pile.pop(), at = Math.min(Math.max(place.get(plate.value), start), end - 1), left = at - start;
    if (left > 0) { plate.left = new TreeNode(rows[first + 1]); pile.push([plate.left, first + 1, start, at]); }
    if (at + 1 < end) { plate.right = new TreeNode(rows[first + 1 + left]); pile.push([plate.right, first + 1 + left, at + 1, end]); }
  }
  return root;
}
`,
    },
    {
      name: 'Hangs smaller numbers on the left',
      js: `
function hangUp(rows, across) {
  const sorted = [...across].sort((a, b) => a - b), turn = new Map(rows.map((number, i) => [number, i])), edge = [];
  for (const number of sorted) {
    const plate = new TreeNode(number);
    while (edge.length && turn.get(edge[edge.length - 1].value) > turn.get(number)) plate.left = edge.pop();
    if (edge.length) edge[edge.length - 1].right = plate;
    edge.push(plate);
  }
  return edge[0];
}
`,
    },
    {
      name: 'Always hangs two plates',
      js: `
function hangUp(rows, across) {
  const plates = rows.map((number) => new TreeNode(number));
  plates.forEach((plate, i) => {
    if (!i) return;
    const above = plates[(i - 1) >> 1];
    if (i % 2) above.left = plate;
    else above.right = plate;
  });
  const place = new Map(across.map((number, i) => [number, i])), last = plates[plates.length - 1], above = plates[(plates.length - 2) >> 1];
  if (plates.length > 1 && above.left === last && place.get(last.value) > place.get(above.value)) { above.left = null; above.right = last; }
  return plates[0];
}
`,
    },
    {
      name: 'Gives a plate to an empty stretch',
      js: `
function hangUp(rows, across) {
  const place = new Map(across.map((number, i) => [number, i])), plates = [];
  rows.forEach((number, i) => {
    const plate = new TreeNode(number), above = plates[(i - 1) >> 1];
    plates.push(plate);
    if (!above) return;
    const left = place.get(number) < place.get(above.value);
    if (left && !above.left) above.left = plate;
    else if (!above.right) above.right = plate;
    else above.left = plate;
  });
  return plates[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the rows like a walk down the branches', text: 'In a note that finishes the left side first, the next plates are the left side. In `rows` the plates of both sides are mixed, so their number does not tell you where one side ends.', wrong: 'Reads the rows as branch after branch', shows: { rows: [5, 1, 7, 4], across: [1, 4, 5, 7] } },
    { title: 'Counting on two plates below each one', text: 'The rule that plate i has its partners at 2i + 1 and 2i + 2 holds only when no row has a gap. Here it holds for the stretches, because the empty ones are counted as well.', wrong: 'Gives a plate to an empty stretch', shows: { rows: [3, 0, 8, 6], across: [3, 8, 0, 6] } },
    { title: 'Using the size of the numbers', text: 'Farther left means earlier in `across`, and not a smaller number. Only in a search tree are both the same.', wrong: 'Hangs smaller numbers on the left', shows: { rows: [6, 10], across: [10, 6] } },
    { title: 'Filtering the list at every plate', text: 'It is right and short, and quick as long as there are few rows. With one plate in each row the list shrinks by a single entry each time, and the work grows with the square of the size.' },
  ],
  questions: [
    { q: 'Is the note of the rows alone enough?', a: 'No. Two plates, 4 and 9, in this order: the 9 can hang on the left or on the right. For three plates the same row note fits five different chimes.' },
    { q: 'What if two plates have the same number?', a: 'Then the place in `across` is no longer clear, and several chimes can give the same two notes. Number the equal ones, if the notes tell them apart, or count all chimes that fit.' },
    { q: 'How can you tell that two notes do not fit together?', a: 'With the open stretches: the next plate must lie inside the first stretch that is not empty. If its place is outside, no chime gives both notes.' },
    { q: 'Which of the two quick ways is better?', a: 'Both look at each plate once. The queue follows the top note and builds row by row, the edge follows the other one and builds from left to right. With the edge the plates may even arrive one by one from the left.' },
  ],
  related: ['rebuild-a-tree-from-two-walks', 'level-order-of-a-tree', 'how-many-trees-fit-two-walks', 'inorder-walk-of-a-tree'],
}
