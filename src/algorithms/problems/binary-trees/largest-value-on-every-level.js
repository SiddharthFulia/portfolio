// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// A pipe of n / 2 joints, at most 480, without a fork, and at its end the rest in full levels.
function deep(n) {
  const long = n < 4 ? n : Math.min(480, n >> 1), value = (i) => ((i * 37) % 91) - 80, cells = [value(0)]
  for (let i = 1; i < long; i++) cells.push(value(i), null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push(value(i))
  return cells
}
const listed = (values) => values.join(', ').replace(/, (?=[^,]*$)/, ' and ')

export default {
  rank: 472,
  title: 'Largest value on every level',
  also: ['find largest value in each tree row', 'maximum of each level of a binary tree', 'level maximum'],
  level: 'easy',
  tags: ['tree', 'breadth-first search', 'depth-first search', 'queue'],
  topics: ['trees', 'queues', 'graph-traversal'],
  about: 'A cooling pipe forks on its way down through a cold store. Find the warmest thermometer of each level, even far below zero.',

  task: [
    'A pipe carries the cold into a store room. It enters at the top, the `root`, and from each joint at most two pipes lead further down. At every joint hangs a thermometer. Its reading in degrees is the value of the node, and most of them are below zero.',
    'Return a list with the warmest reading of each level, beginning at the top. A level is all joints that are equally far from the root. Without any joint the list is empty. The examples list the readings level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'warmestPerLevel',
    takes: { root: { type: 'tree', label: 'Thermometers, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 11 } },
    gives: 'int[]',
  },
  examples: [
    { in: { root: [4, -7, -2, -3, -12, null, -9, null, null, -8, -15] }, out: [4, -2, -3, -8], why: 'Below the 4 the levels hold -7 and -2, then -3, -12 and -9, then -8 and -15. The -8 hangs below the coldest joint of the level above.' },
    { in: { root: [-6, null, -11, -20] }, out: [-6, -11, -20], why: 'Each level has one joint, so its reading is the warmest one.' },
    { in: { root: [3, 1, 3, 9, 2, 5] }, out: [3, 3, 9], why: 'The 9 hangs below the 1. That the 3 beside it was warmer makes no difference for the next level.' },
  ],
  limits: [
    { is: '0 to 100,000 joints', so: 'Every joint can be the warmest of its level, so each needs one look. More than one is wasted.' },
    { is: 'At most 500 levels', so: 'The answer has 500 numbers at most. That is all you really have to keep in mind.', met: ({ root }) => levels(root) === 500 },
    { is: 'Readings from -1,000 to 1,000', so: 'A whole level can lie below zero. A best value that begins at 0 would never be beaten there.' },
  ],
  hints: [
    'What is the warmest of -3, -12 and -9? Which number do you begin with, so that the comparison works below zero too?',
    'If you hold one whole level in a list, you find its warmest value in one pass, and in the same pass you can collect the next level.',
    'Or walk down pipe after pipe in any order. You need one number for each level and must know on which level you are. What happens when you are the first one there?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the pipe with its thermometers' }, answer: { type: 'row', label: 'warmest reading of level 0, 1, 2, …' } },
    *steps({ root: cells }) {
      const draw = (say, tone, n, mark = {}) => ({ say, tree: { cells, tone }, answer: { cells: [4, -2, -3, -8].slice(0, n), tone: mark } })
      yield draw('Eight joints on four levels. For each level the warmest reading is wanted. The top level is the 4 alone.', { good: [0] }, 1, { good: [0] })
      yield draw('On level 1 hang -7 and -2. Below zero the smaller step from 0 is the warmer one: -2.', { bad: [1], good: [2] }, 2, { good: [1] })
      yield draw('Level 2 holds -3, -12 and -9. The warmest is -3. It hangs below -7, not below the winner of the level above.', { bad: [4, 6], good: [3] }, 3, { good: [2] })
      yield draw('Level 3 holds -8 and -15. No reading is above zero, but the answer is not 0: it has to be a reading of this level.', { bad: [10], good: [9] }, 4, { good: [3] })
      yield draw('Four levels, four numbers, from top to bottom: 4, -2, -3, -8.', { good: [0, 2, 3, 9] }, 4, { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'No joint', in: { root: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One joint below zero', in: { root: [-5] }, breaks: 'Code that begins each level with 0.', catches: ['Begins each level with 0'] },
    { name: 'Equal readings', in: { root: [-4, -4, -4, -4, null, null, -4] }, breaks: 'Code that begins each level with 0.', catches: ['Begins each level with 0'] },
    { name: 'Warmer from level to level', in: { root: [-9, -8, -10, -7, -6, -5] }, breaks: 'Code that goes down only at the warmest joint.', catches: ['Begins each level with 0', 'Goes down only at the warmest joint', 'Takes the last joint of each level'] },
    { name: 'Warmest left, in the middle, right', in: { root: [0, 7, 2, 1, 8, 3, 2, 1, 2, 3, 4, 5, 6, 7, 9] }, breaks: 'Code that takes the last joint of each level.', catches: ['Goes down only at the warmest joint', 'Takes the last joint of each level'] },
    { name: 'The warm side ends early', in: { root: [1, 50, -30, null, null, -40, -35, -60, null, null, -50] }, breaks: 'Code that keeps the best value of the level above.', catches: ['Begins each level with 0', 'Goes down only at the warmest joint', 'Keeps the best value of the level above', 'Takes the last joint of each level'] },
    { name: 'Coldest and warmest reading', in: { root: [-1000, 1000, -1000, null, -1000] }, breaks: 'Code that keeps the best value of the level above, or that takes the last joint of each level.', catches: ['Begins each level with 0', 'Keeps the best value of the level above', 'Takes the last joint of each level'] },
    { name: 'Pipe with 500 joints', in: { root: [-500, ...Array.from({ length: 998 }, (_, i) => (i % 2 ? null : -499 + i / 2))].slice(0, 998) }, breaks: 'Code that begins each level with 0.', catches: ['Begins each level with 0'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that goes down only at the warmest joint, or that keeps the best value of the level above.', catches: ['Begins each level with 0', 'Goes down only at the warmest joint', 'Keeps the best value of the level above', 'Takes the last joint of each level'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that goes down only at the warmest joint, or that takes the last joint of each level.', catches: ['Begins each level with 0', 'Goes down only at the warmest joint', 'Keeps the best value of the level above', 'Takes the last joint of each level'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, n > 11 ? -1000 : -30, n > 11 ? 1000 : 9) }),
  worst: (n) => ({ root: deep(n) }),

  approaches: [
    {
      id: 'level-by-level',
      name: 'Hold one level and take its warmest',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each joint stands in one level and is compared once. The list holds a whole level, and the lowest one can have half of all joints.',
      idea: [
        'Take the joints of one level into a list. The first level is the root alone. Go through the list and remember the warmest reading. Begin with the first one of the level, not with 0.',
        'In the same pass collect the joints below. They are the next level. Write the warmest reading down and go on until a level is empty.',
      ],
      right: 'If the list holds exactly one level, the joints right below its members are exactly the next one: each joint has one pipe above it, and that comes from the level before. So every reading is compared with those of its own level and with no others. As the best begins with a reading of the level, the result is one too, even if all are negative.',
      use: 'When a level is wanted as a whole: its largest value, its sum, its number of nodes. The count of levels does not matter here.',
      views: { tree: { type: 'tree', label: 'the pipe, blue: this level' }, warmest: { type: 'row', label: 'warmest: one number per level' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = [], warmest = []
        let level = cells.length ? [0] : []
        const draw = (at, say, tone = {}, mark = {}, vars = {}) => ({ at, say, vars, tree: { cells, tone: { kept: done, pair: level, ...tone } }, warmest: { cells: warmest, tone: mark } })
        yield draw('begin', cells.length ? `Compare only what hangs on the same level. The first level is the joint at the top with ${cells[0]}.` : 'There is no joint, so there is no level either.')
        while (level.length) {
          let best = level[0]
          yield draw('start', level.length === 1 ? `Level ${warmest.length} has only this joint, so ${cells[best]} is its warmest reading.` : `Level ${warmest.length} holds ${listed(level.map((i) => cells[i]))}. Begin with the first of them: ${cells[best]} is the warmest so far.`, { good: [best] }, {}, { best: cells[best] })
          for (const i of level.slice(1)) {
            const warmer = cells[i] > cells[best], old = best
            if (warmer) best = i
            yield draw('compare', warmer ? `${cells[i]} is warmer than ${cells[old]}. From now on ${cells[i]} counts.` : cells[i] === cells[best] ? `${cells[i]} is just as warm. Nothing changes.` : `${cells[i]} is colder than ${cells[best]}, so ${cells[best]} stays.`, warmer ? { bad: [old], good: [i] } : { bad: [i], good: [best] }, {}, { best: cells[best] })
          }
          done.push(...level)
          warmest.push(cells[best])
          level = level.flatMap((i) => kids[i].filter((k) => k !== null))
          yield draw('store', `Write down ${warmest.at(-1)}. ${level.length ? `The joints right below are the next level: ${listed(level.map((i) => cells[i]))}.` : 'Nothing hangs below this level.'}`, {}, { good: [warmest.length - 1] })
        }
        yield draw('end', warmest.length ? `No level is left. ${warmest.length === 1 ? 'One level, one number' : `${warmest.length} levels, ${warmest.length} numbers`}: ${warmest.join(', ')}.` : 'The list stays empty.', {}, { good: warmest.map((_, i) => i) })
        return warmest
      },
      code: {
        python: `
def warmest_per_level(root):
    warmest = []
    level = [root] if root else []      #@ begin
    while level:
        best = level[0].value           #@ start
        following = []
        for node in level:
            best = max(best, node.value)  #@ compare
            if node.left:
                following.append(node.left)
            if node.right:
                following.append(node.right)
        warmest.append(best)            #@ store
        level = following               #@ store
    return warmest                      #@ end
`,
        js: `
function warmestPerLevel(root) {
  const warmest = [];
  let level = root ? [root] : [];              //@ begin
  while (level.length > 0) {
    let best = level[0].value;                 //@ start
    const next = [];
    for (const node of level) {
      if (node.value > best) best = node.value; //@ compare
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    warmest.push(best);                        //@ store
    level = next;                              //@ store
  }
  return warmest;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] warmestPerLevel(TreeNode root) {
    List<Integer> warmest = new ArrayList<>();
    List<TreeNode> level = new ArrayList<>();
    if (root != null) level.add(root);                  //@ begin
    while (!level.isEmpty()) {
      int best = level.get(0).value;                    //@ start
      List<TreeNode> next = new ArrayList<>();
      for (TreeNode node : level) {
        best = Math.max(best, node.value);              //@ compare
        if (node.left != null) next.add(node.left);
        if (node.right != null) next.add(node.right);
      }
      warmest.add(best);                                //@ store
      level = next;                                     //@ store
    }
    return warmest.stream().mapToInt(x -> x).toArray(); //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> warmestPerLevel(TreeNode* root) {
  vector<int> warmest;
  vector<TreeNode*> level;
  if (root) level.push_back(root);            //@ begin
  while (!level.empty()) {
    int best = level[0]->value;               //@ start
    vector<TreeNode*> next;
    for (TreeNode* node : level) {
      best = max(best, node->value);          //@ compare
      if (node->left) next.push_back(node->left);
      if (node->right) next.push_back(node->right);
    }
    warmest.push_back(best);                  //@ store
    level = next;                             //@ store
  }
  return warmest;                             //@ end
}
`,
      },
    },
    {
      id: 'one-number-each',
      name: 'Walk down and keep one number per level',
      time: 'O(n)', space: 'O(h)',
      cost: 'One comparison for each of the n joints. In memory are the list with one number per level and the open calls: h of each for h levels.',
      idea: [
        'No level has to be in memory as a whole. For the warmest reading one number per level is enough: the best one seen there so far.',
        'So walk down pipe after pipe and count along how deep you are. Compare each reading with the number of its level. If the list has no number for this level yet, you are the first one there, and your reading opens it.',
      ],
      right: 'Each joint is visited once and compared with the number of its own level only. After that this number is the largest of all readings seen there. The order in which they come does not matter for a largest value, so the walk may jump between the levels as it likes. When a level is entered for the first time, the list is just as long as the level is deep, so the new number lands in the right place.',
      use: 'When the tree is wide and only one number per level is asked. For very deep trees take the levels one by one, because every open call needs room.',
      views: { tree: { type: 'tree', label: 'the pipe, blue: the way down to here' }, warmest: { type: 'row', label: 'warmest so far: one number per level' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = [], open = [], warmest = []
        const draw = (at, say, tone = {}, depth, mark = 'now', vars = {}) => ({ at, say, vars: depth === undefined ? {} : { depth, ...vars }, tree: { cells, tone: { kept: done, pair: open, ...tone } }, warmest: { cells: warmest, at: depth === undefined || depth >= warmest.length ? {} : { depth }, tone: depth === undefined || depth >= warmest.length ? {} : { [mark]: [depth] } } })
        yield draw('begin', cells.length ? 'Walk down pipe after pipe. For each level remember a single number, the warmest reading so far. The list is still empty.' : 'There is no joint, so nothing is to be compared.', { now: cells.length ? [0] : [] })
        function* walk(i, depth) {
          const v = cells[i]
          if (depth === warmest.length) {
            warmest.push(v)
            yield draw('first', depth < 2 ? `Nobody has been on level ${depth} yet, so ${v} is the warmest reading there so far, ${depth && v < 0 ? 'even though it is below zero' : 'whatever its size'}.` : `Level ${depth} is new as well. ${v} is the first reading there and opens a place in the list.`, { now: [i] }, depth, 'good')
          } else {
            const old = warmest[depth]
            if (v > old) warmest[depth] = v
            yield draw('compare', v > old ? `${v} hangs on level ${depth}, where ${old} was the warmest so far. ${v} is warmer and takes its place.` : `${v} hangs on level ${depth}. The ${old} there is ${v === old ? 'just as warm' : 'warmer'} and stays.`, { now: [i] }, depth, v > old ? 'good' : 'now')
          }
          open.push(i)
          const below = kids[i].filter((k) => k !== null)
          for (const [n, k] of below.entries()) {
            if (n) yield draw('down', `All pipes on the left of ${v} are done. Back to level ${depth}, now to the right.`, { now: [i], pair: open.slice(0, -1) }, depth)
            yield* walk(k, depth + 1)
          }
          open.pop()
          done.push(i)
        }
        if (cells.length) yield* walk(0, 0)
        yield { ...draw('end', warmest.length ? `Every joint was compared once. The warmest readings are ${warmest.join(', ')}.` : 'The list stays empty.'), warmest: { cells: warmest, tone: { good: warmest.map((_, i) => i) } } }
        return warmest
      },
      code: {
        python: `
def warmest_per_level(root):
    warmest = []

    def walk(node, depth):
        if not node:
            return
        if depth == len(warmest):
            warmest.append(node.value)                         #@ first
        else:
            warmest[depth] = max(warmest[depth], node.value)   #@ compare
        walk(node.left, depth + 1)                             #@ down
        walk(node.right, depth + 1)                            #@ down

    walk(root, 0)                                              #@ begin
    return warmest                                             #@ end
`,
        js: `
function warmestPerLevel(root) {
  const warmest = [];

  function walk(node, depth) {
    if (!node) return;
    if (depth === warmest.length) warmest.push(node.value);             //@ first
    else if (node.value > warmest[depth]) warmest[depth] = node.value;  //@ compare
    walk(node.left, depth + 1);                                         //@ down
    walk(node.right, depth + 1);                                        //@ down
  }

  walk(root, 0);                                                        //@ begin
  return warmest;                                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] warmestPerLevel(TreeNode root) {
    List<Integer> warmest = new ArrayList<>();
    walk(root, 0, warmest);                                              //@ begin
    return warmest.stream().mapToInt(x -> x).toArray();                  //@ end
  }

  static void walk(TreeNode node, int depth, List<Integer> warmest) {
    if (node == null) return;
    if (depth == warmest.size()) warmest.add(node.value);                //@ first
    else warmest.set(depth, Math.max(warmest.get(depth), node.value));   //@ compare
    walk(node.left, depth + 1, warmest);                                 //@ down
    walk(node.right, depth + 1, warmest);                                //@ down
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void walk(TreeNode* node, int depth, vector<int>& warmest) {
  if (!node) return;
  if (depth == (int)warmest.size()) warmest.push_back(node->value);      //@ first
  else warmest[depth] = max(warmest[depth], node->value);                //@ compare
  walk(node->left, depth + 1, warmest);                                  //@ down
  walk(node->right, depth + 1, warmest);                                 //@ down
}

vector<int> warmestPerLevel(TreeNode* root) {
  vector<int> warmest;
  walk(root, 0, warmest);                                                //@ begin
  return warmest;                                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins each level with 0',
      js: `
function warmestPerLevel(root) {
  const warmest = [];
  let level = root ? [root] : [];
  while (level.length) {
    let best = 0;
    for (const node of level) best = Math.max(best, node.value);
    warmest.push(best);
    level = level.flatMap((node) => [node.left, node.right].filter((x) => x));
  }
  return warmest;
}
`,
    },
    {
      name: 'Goes down only at the warmest joint',
      js: `
function warmestPerLevel(root) {
  const warmest = [];
  let level = root ? [root] : [];
  while (level.length) {
    const best = level.reduce((a, b) => (b.value > a.value ? b : a));
    warmest.push(best.value);
    level = [best.left, best.right].filter((x) => x);
  }
  return warmest;
}
`,
    },
    {
      name: 'Keeps the best value of the level above',
      js: `
function warmestPerLevel(root) {
  const warmest = [];
  let level = root ? [root] : [], best = -Infinity;
  while (level.length) {
    for (const node of level) best = Math.max(best, node.value);
    warmest.push(best);
    level = level.flatMap((node) => [node.left, node.right].filter((x) => x));
  }
  return warmest;
}
`,
    },
    {
      name: 'Takes the last joint of each level',
      js: `
function warmestPerLevel(root) {
  const last = [];
  let level = root ? [root] : [];
  while (level.length) {
    last.push(level[level.length - 1].value);
    level = level.flatMap((node) => [node.left, node.right].filter((x) => x));
  }
  return last;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with 0', text: 'A level that lies entirely below zero never beats a 0, and the answer names a reading that does not exist. Begin with the first value of the level.', wrong: 'Begins each level with 0', shows: { root: [-3, -8] } },
    { title: 'Following the largest value downwards', text: 'The warmest reading of a level can hang below a cold joint. A level is complete only if the children of all its joints are in it.', wrong: 'Goes down only at the warmest joint', shows: { root: [1, 2, 3, 9, null, 4] } },
    { title: 'Not beginning anew on the next level', text: 'If the variable for the best value stands outside the loop over the levels, it still holds the largest value from above. A colder level then gets a number that is not its own.', wrong: 'Keeps the best value of the level above', shows: { root: [6, 2] } },
    { title: 'Mixing two levels in one queue', text: 'With a single queue the next level is added while the current one is still being read. Note how many joints belong to the level before you begin, or collect the next one in a list of its own.' },
  ],
  questions: [
    { q: 'Why does the deep walk need less memory?', a: 'It keeps a single number for each level, not the level itself. In a full tree with 100,000 nodes the lowest level has more than 34,000 of them, but there are only 17 levels.' },
    { q: 'Does it work for the smallest value or the sum too?', a: 'Yes. Everything that can be brought up to date with one more value goes the same way: smallest, sum, count. For the middle value of a level you need all of them.' },
    { q: 'Does the order of the visits matter?', a: 'Not for the largest value. You may go right before left. You only have to reach a parent before its children, so that no level is skipped when the list grows.' },
    { q: 'What number can I begin with if a level could be empty?', a: 'Then take the smallest number of your language, or a mark for “no value”. Here a level always has at least one node, so its first value is the simplest start.' },
  ],
  related: ['level-order-of-a-tree', 'view-of-a-tree-from-the-right', 'levels-in-zigzag'],
}
