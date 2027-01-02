// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// A passage without side ways: every chamber has only a left child.
const line = (n, v) => [v, ...Array.from({ length: 2 * n - 3 }, (_, i) => (i % 2 ? null : v))]
// A passage of n / 2 chambers, at most 480, and at its end the rest in full levels.
function deep(n) {
  const long = n < 4 ? n : Math.min(480, n >> 1), value = (i) => 1 + ((i * 7) % 90), cells = [value(0)]
  for (let i = 1; i < long; i++) cells.push(value(i), null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push(value(i))
  return cells
}
// The way from the root to a chamber.
function wayTo(kids, i) {
  const way = [i]
  while (way[0] !== 0) way.unshift(kids.findIndex((k) => k.includes(way[0])))
  return way
}
const add = (numbers) => numbers.reduce((a, b) => a + b, 0)
const written = (numbers) => numbers.map((x, i) => (i === 0 ? `${x}` : x < 0 ? `- ${-x}` : `+ ${x}`)).join(' ')

export default {
  rank: 267,
  title: 'Does a path to a leaf have this sum',
  known: ['root-to-leaf path'],
  also: ['path sum', 'root to leaf path sum', 'has path sum in a binary tree'],
  level: 'easy',
  tags: ['tree', 'recursion', 'depth-first search', 'stack'],
  topics: ['trees', 'graph-traversal'],
  about: 'Is there a way from the root down to a leaf on which the values add up to exactly the number you are given?',

  task: [
    'You go into a cave with an empty purse. The entrance hall is the `root`, and from each chamber at most two passages lead further down. The value of a chamber says how many coins you find there. If it is negative, you have to pay that many, on credit if need be.',
    'Only a chamber without a passage further down, a leaf of the tree, has a ladder to the outside. You never turn round. Return `true` if you can come out with exactly `target` coins, else `false`. A cave without any chamber gives `false`. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'hasPathWithSum',
    takes: {
      root: { type: 'tree', label: 'Chambers, level by level', min: -1000, max: 1000, least: 0, upTo: 20000, most: 11 },
      target: { type: 'int', label: 'Coins at the end', min: -500000, max: 500000 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { root: [6, 4, 9, 3, 8, null, -5, null, null, 1], target: 10 }, out: true, why: '6 + 9 - 5 = 10, and the chamber with -5 has a ladder. On the way there you had 15 for a while.' },
    { in: { root: [6, 4, 9, 3, 8, null, -5, null, null, 1], target: 15 }, out: false, why: '6 + 9 = 15, but the 9 is no exit: a passage goes on to -5. The three ways out bring 13, 19 and 10.' },
    { in: { root: [7, 3], target: 7 }, out: false, why: 'In the hall you have 7 coins. It has a passage on the left, so there is no ladder. The only way out brings 10.' },
  ],
  limits: [
    { is: '0 to 20,000 chambers', so: 'There can be 10,000 ways out. Adding up each of them from the top repeats most of the work.' },
    { is: 'At most 500 levels', so: 'If a function calls itself for every level (a recursion), 500 calls are open at most. That is allowed everywhere.', met: ({ root }) => levels(root) === 500 },
    { is: 'Values from -1,000 to 1,000, a target from -500,000 to 500,000', so: 'The sum can go up and down on the way. Having too many coins is no reason to give up.', met: ({ root, target }) => target === 500000 && root[0] === 1000 },
  ],
  hints: [
    'Two things have to come together: the sum is right, and the chamber is a leaf. How do you recognise a leaf?',
    'Two ways that part only at the end have nearly the same sum. What could you take along so that you need not begin at the top again?',
    'Standing in a chamber, ask how many coins are still missing. For the passage on the left that is the same question again with a smaller number.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the cave' } },
    *steps({ root: cells, target }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, tree: { cells, tone } })
      yield draw(`A cave with seven chambers. You want to come out with exactly ${target} coins.`, { now: [0] }, { target })
      yield draw('Only a chamber with nothing below it has a ladder: 3, 1 and -5.', { pair: [3, 6, 9] }, { target })
      yield draw('In the 4 you would have 6 + 4 = 10 coins. But there is no ladder, so this does not count.', { bad: [0, 1] }, { target, coins: 10 })
      yield draw('The way 6, 4, 3 brings 13, and 6, 4, 8, 1 brings 19. Neither is right.', { bad: [3, 9], kept: [0, 1, 4] }, { target })
      yield draw('On the right you have 6 + 9 = 15 at first. That is too much, but it is not the end.', { now: [0, 2] }, { target, coins: 15 })
      yield draw('In the last chamber you pay 5. Ten coins are left, and here is a ladder: true.', { good: [0, 2, 6] }, { target, coins: 10 })
    },
  },
  hidden: [
    { name: 'No chamber', in: { root: [], target: 0 }, breaks: 'Code that takes a missing passage for an exit.', catches: ['Takes a missing passage for an exit'] },
    { name: 'Only the hall, right', in: { root: [4], target: 4 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Only the hall, wrong', in: { root: [4], target: 5 }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Right too early', in: { root: [2, 3, 4, 1, 5, 6, 7], target: 5 }, breaks: 'Code that is content with any chamber, not only a leaf.', catches: ['Is content with any chamber, not only a leaf'] },
    { name: 'A chamber with one passage', in: { root: [5, null, 8, 2], target: 13 }, breaks: 'Code that is content with any chamber, not only a leaf.', catches: ['Is content with any chamber, not only a leaf', 'Takes a missing passage for an exit'] },
    { name: 'All values negative', in: { root: [-2, -3, -4, null, -5], target: -10 }, breaks: 'Code that turns round as soon as there are more coins than wanted.', catches: ['Turns round as soon as there are more coins than wanted'] },
    { name: 'Down to zero', in: { root: [3, -3, 1, 0, 2], target: 0 }, breaks: 'Code that looks only at the richer of two passages.', catches: ['Turns round as soon as there are more coins than wanted', 'Looks only at the richer of two passages'] },
    { name: 'More than wanted on the way', in: { root: [1, 20, 30, -9, -8, -25, 4], target: 6 }, breaks: 'Code that looks only at the richer of two passages, or that turns round as soon as there are more coins than wanted.', catches: ['Turns round as soon as there are more coins than wanted', 'Looks only at the richer of two passages'] },
    { name: 'One passage with 500 levels', in: { root: line(500, 1000), target: 500000 }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: '80 levels with tolls only', in: { root: line(80, -1000), target: -80000 }, breaks: 'Code that turns round as soon as there are more coins than wanted.', catches: ['Turns round as soon as there are more coins than wanted'] },
    { name: '500 levels down to -500,000', in: { root: Array.from({ length: 999 }, (_, i) => (i % 2 ? null : -1000)), target: -500000 }, breaks: 'Code that gives up as soon as the sum falls below the goal or below 0.', catches: ['Turns round as soon as there are more coins than wanted'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that looks only at the richer of two passages, or that turns round as soon as there are more coins than wanted.', catches: ['Turns round as soon as there are more coins than wanted', 'Looks only at the richer of two passages'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n = r.int(0, 11)) {
    const cells = r.tree(n, n > 11 ? -99 : -4, n > 11 ? 99 : 9), kids = kidsOf(cells)
    if (!n) return { root: [], target: r.int(-1, 1) }
    const places = cells.map((_, i) => i).filter((i) => cells[i] !== null), leaves = places.filter((i) => kids[i].every((k) => k === null))
    const target = r.chance(0.15) ? r.int(-5, 20) : add(wayTo(kids, r.pick(r.chance(0.6) ? leaves : places)).map((i) => cells[i]))
    return { root: cells, target }
  },
  worst: (n) => ({ root: deep(n), target: 500000 }),

  approaches: [
    {
      id: 'whole-paths',
      name: 'Add up the whole way at every exit',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'You visit each of the n chambers once. At every leaf the way is added up again from the top, that is up to h numbers for h levels.',
      idea: [
        'Walk through the whole cave and write down the chambers between the hall and yourself. When you go into a chamber, add its value to the list. When you go back up, cross it out again.',
        'At a leaf the list holds exactly one complete way. Add it up and compare the sum with the target.',
      ],
      right: 'The walk visits every leaf, and to each leaf there is only one way from the root. At that moment the list holds this way and nothing else, because everything from side passages was crossed out on the way back. So every possible sum is checked once.',
      use: 'When you want to see the ways themselves, for example to print all that fit. If only yes or no is asked, the sum alone is enough.',
      views: { tree: { type: 'tree', label: 'the cave' }, way: { type: 'row', label: 'way: from the hall to here' } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells), way = [], done = []
        const draw = (at, say, tone, mark, vars = {}) => ({ at, say, vars: { target, ...vars }, tree: { cells, tone: { kept: done, ...tone } }, way: { cells: way.map((i) => cells[i]), tone: mark } })
        if (!cells.length) { yield draw('gap', 'There is no chamber, so there is no exit either: false.', {}, {}); return false }
        function* walk(i) {
          if (i === null) return false
          way.push(i)
          yield draw('enter', way.length > 1 || kids[0].every((k) => k === null) ? `Go into ${cells[i]} and write it down.` : `Wanted is an exit with ${target} coins. Write down the way you go, then you can add it up at each exit. Begin with ${cells[0]}.`, { now: [i], pair: way.slice(0, -1) }, { now: [way.length - 1] })
          if (kids[i].every((k) => k === null)) {
            const numbers = way.map((k) => cells[k]), sum = add(numbers)
            yield draw('leaf', `Here is a ladder. Add up the way: ${numbers.length > 1 ? `${written(numbers)} = ${sum}` : sum}. ${sum === target ? 'That is the target.' : `The target is ${target}, so this is not it.`}`, sum === target ? { good: way } : { bad: way }, sum === target ? { good: way.map((_, k) => k) } : { bad: way.map((_, k) => k) }, { sum })
            if (sum === target) return true
          } else if ((yield* walk(kids[i][0])) || (yield* walk(kids[i][1]))) return true
          done.push(i)
          yield draw('leave', `${kids[i].every((k) => k === null) ? 'Go back up' : `Everything below ${cells[i]} is checked. Go back up`} and cross out ${cells[i]}.`, { bad: [i], pair: way.slice(0, -1) }, { bad: [way.length - 1] })
          way.pop()
          return false
        }
        const found = yield* walk(0)
        yield draw('end', found ? 'One way that fits is enough: true.' : 'No way out has the right sum: false.', found ? { good: way } : {}, found ? { good: way.map((_, k) => k) } : {})
        return found
      },
      code: {
        python: `
def has_path_with_sum(root, target):
    way = []

    def walk(node):
        if not node:
            return False                #@ gap
        way.append(node.value)          #@ enter
        if not node.left and not node.right:
            found = sum(way) == target  #@ leaf
        else:
            found = walk(node.left) or walk(node.right)
        way.pop()                       #@ leave
        return found

    return walk(root)                   #@ end
`,
        js: `
function hasPathWithSum(root, target) {
  const way = [];
  function walk(node) {
    if (!node) return false;              //@ gap
    way.push(node.value);                 //@ enter
    let found;
    if (!node.left && !node.right) {
      let sum = 0;
      for (const x of way) { sum += x; }  //@ leaf
      found = sum === target;             //@ leaf
    } else {
      found = walk(node.left) || walk(node.right);
    }
    way.pop();                            //@ leave
    return found;
  }
  return walk(root);                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean walk(TreeNode node, List<Integer> way, int target) {
    if (node == null) return false;                //@ gap
    way.add(node.value);                           //@ enter
    boolean found;
    if (node.left == null && node.right == null) {
      int sum = 0;
      for (int x : way) sum += x;                  //@ leaf
      found = sum == target;                       //@ leaf
    } else {
      found = walk(node.left, way, target) || walk(node.right, way, target);
    }
    way.remove(way.size() - 1);                    //@ leave
    return found;
  }

  static boolean hasPathWithSum(TreeNode root, int target) {
    return walk(root, new ArrayList<>(), target);  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool walk(TreeNode* node, vector<int>& way, int target) {
  if (!node) return false;         //@ gap
  way.push_back(node->value);      //@ enter
  bool found;
  if (!node->left && !node->right) {
    int sum = 0;
    for (int x : way) sum += x;    //@ leaf
    found = sum == target;         //@ leaf
  } else {
    found = walk(node->left, way, target) || walk(node->right, way, target);
  }
  way.pop_back();                  //@ leave
  return found;
}

bool hasPathWithSum(TreeNode* root, int target) {
  vector<int> way;
  return walk(root, way, target);  //@ end
}
`,
      },
    },
    {
      id: 'what-is-missing',
      name: 'Pass down what is still missing',
      time: 'O(n)', space: 'O(h)',
      cost: 'One subtraction in each of the n chambers. For every level down to where you are, one call is open.',
      idea: [
        'You do not need to know the way, only how many coins are missing. In each chamber take its value off the target. What remains is the target for the passages below.',
        'So the same function can answer the question for a smaller cave with a smaller number. At a leaf there is nothing below, and the answer is `true` if exactly nothing is missing.',
      ],
      right: 'A way from here to a leaf has the sum `target` exactly if the part behind this chamber has the sum `target` minus its value. This part goes through the left or the right passage, and both are asked. For a leaf there is no further part, so the remainder has to be 0. A gap is not a leaf, so it gives `false`.',
      use: 'The usual way. The function is a few lines long, and the same thought answers how many ways there are or which one is the cheapest.',
      views: { tree: { type: 'tree', label: 'the cave, below: the number wanted there' } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells), done = [], open = []
        const wants = {} // what is wanted in each chamber on the way
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, tree: { cells, tone: { kept: done, pair: open, ...tone }, notes: { ...wants } } })
        if (!cells.length) { yield draw('gap', 'There is no chamber, so there is no exit either: false.', { target }); return false }
        function* ask(i, wanted) {
          const rest = wanted - cells[i], leaf = kids[i].every((k) => k === null)
          wants[i] = wanted
          if (leaf) {
            yield draw(['rest', 'leaf'], `In ${cells[i]} you want ${wanted}. This leaves ${rest}, and here is a ladder. ${rest === 0 ? 'Nothing is missing: true.' : 'It should be 0, so not this way.'}`, { target: wanted, rest }, rest === 0 ? { good: [...open, i], pair: [] } : { bad: [i] })
            if (rest) { done.push(i); delete wants[i] }
            return rest === 0
          }
          yield draw('rest', i === 0 ? `Wanted is a way out with ${wanted} coins. The hall counts ${cells[0]}, so the rest of the way has to bring ${rest}.` : `In ${cells[i]} you want ${wanted}. ${wanted} ${cells[i] < 0 ? `+ ${-cells[i]}` : `- ${cells[i]}`} = ${rest}, so this has to come from below.`, { target: wanted, rest }, { now: [i] })
          open.push(i)
          for (const [k, side] of [[kids[i][0], 'left'], [kids[i][1], 'right']]) {
            if (k === null) yield draw(['down', 'gap'], `No passage goes down on the ${side} of ${cells[i]}. A gap is no exit: false.`, { target: rest }, { now: [i] })
            else if (yield* ask(k, rest)) return true
          }
          open.pop()
          done.push(i)
          yield draw('down', `Below ${cells[i]} no way brings ${rest}: false.`, { target: wanted, rest }, { bad: [i] })
          delete wants[i]
          return false
        }
        return yield* ask(0, target)
      },
      code: {
        python: `
def has_path_with_sum(root, target):
    if not root:
        return False                                                                  #@ gap
    rest = target - root.value                                                        #@ rest
    if not root.left and not root.right:
        return rest == 0                                                              #@ leaf
    return has_path_with_sum(root.left, rest) or has_path_with_sum(root.right, rest)  #@ down
`,
        js: `
function hasPathWithSum(root, target) {
  if (!root) return false;                                                     //@ gap
  const rest = target - root.value;                                            //@ rest
  if (!root.left && !root.right) return rest === 0;                            //@ leaf
  return hasPathWithSum(root.left, rest) || hasPathWithSum(root.right, rest);  //@ down
}
`,
        java: `
class Solution {
  static boolean hasPathWithSum(TreeNode root, int target) {
    if (root == null) return false;                                              //@ gap
    int rest = target - root.value;                                              //@ rest
    if (root.left == null && root.right == null) return rest == 0;               //@ leaf
    return hasPathWithSum(root.left, rest) || hasPathWithSum(root.right, rest);  //@ down
  }
}
`,
        cpp: `
bool hasPathWithSum(TreeNode* root, int target) {
  if (!root) return false;                                                       //@ gap
  int rest = target - root->value;                                               //@ rest
  if (!root->left && !root->right) return rest == 0;                             //@ leaf
  return hasPathWithSum(root->left, rest) || hasPathWithSum(root->right, rest);  //@ down
}
`,
      },
    },
    {
      id: 'own-stack',
      name: 'Keep a stack of chambers and their sums',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every chamber is put on the stack once and taken off once. At most one side passage per level is waiting there.',
      idea: [
        'Use a stack of your own instead of the recursion, a pile on which the last thing put on comes off first. Each entry is a chamber together with the coins you have after it.',
        'Take the top entry off. If it is a leaf, compare its sum with the target. Otherwise put its children on the stack, each with its own sum. Put the right one on first, then the left one is on top and comes next.',
      ],
      right: 'The sum next to a chamber is the sum of the only way that leads there: it is right for the root, and a child gets the sum of its parent plus its own value. Every chamber comes onto the stack, because its parent did. So each leaf is compared with the right sum.',
      use: 'For very deep trees, where a recursion breaks off, or when you want to stop and go on later. The entries say all there is to know.',
      views: { tree: { type: 'tree', label: 'the cave' }, todo: { type: 'stack', label: 'todo: chamber, coins' } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells), done = [], todo = []
        const draw = (at, say, vars, tone = {}, mark = {}) => ({ at, say, vars: { target, ...vars }, tree: { cells, tone: { pair: todo.map(([i]) => i), kept: done, ...tone } }, todo: { cells: todo.map(([i, sum]) => `${cells[i]}, ${sum}`), tone: mark } })
        if (cells.length) todo.push([0, cells[0]])
        yield draw('begin', cells.length ? `Which chambers are still to be looked at, and with how many coins do you come there? Put that on a stack. First the hall with ${cells[0]}.` : 'There is no chamber, so the stack stays empty.', {}, {}, { now: cells.length ? [0] : [] })
        while (todo.length) {
          const [i, sum] = todo.pop()
          if (kids[i].every((k) => k === null)) {
            yield draw(sum === target ? ['take', 'leaf', 'out'] : ['take', 'leaf'], `Take off ${cells[i]} with ${sum} coins. It is a leaf. ${sum === target ? 'The sum is right: true.' : `Wanted are ${target}, so go on.`}`, { sum }, sum === target ? { good: [i], pair: [] } : { bad: [i] })
            if (sum === target) return true
            done.push(i)
            continue
          }
          const [l, r] = kids[i], added = [r, l].filter((k) => k !== null)
          for (const k of added) todo.push([k, sum + cells[k]])
          yield draw(['take', 'push'], `Take off ${cells[i]} with ${sum} coins. ${sum === target ? 'The sum is right, but it is no leaf. ' : ''}Put on ${added.map((k) => `${cells[k]} with ${sum + cells[k]}`).join(', then ')}.`, { sum }, { now: [i] }, { now: added.map((_, k) => todo.length - added.length + k) })
          done.push(i)
        }
        yield draw('end', cells.length ? 'The stack is empty and no leaf had the right sum: false.' : 'Without a chamber there is no way out: false.', {})
        return false
      },
      code: {
        python: `
def has_path_with_sum(root, target):
    todo = [(root, root.value)] if root else []                   #@ begin
    while todo:
        node, total = todo.pop()                                  #@ take
        if not node.left and not node.right and total == target:  #@ leaf
            return True                                           #@ out
        if node.right:                                            #@ push
            todo.append((node.right, total + node.right.value))   #@ push
        if node.left:                                             #@ push
            todo.append((node.left, total + node.left.value))     #@ push
    return False                                                  #@ end
`,
        js: `
function hasPathWithSum(root, target) {
  const todo = root ? [[root, root.value]] : [];         //@ begin
  while (todo.length) {
    const [node, sum] = todo.pop();                      //@ take
    const { left, right } = node;
    if (!left && !right && sum === target) return true;  //@ leaf out
    if (right) todo.push([right, sum + right.value]);    //@ push
    if (left) todo.push([left, sum + left.value]);       //@ push
  }
  return false;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasPathWithSum(TreeNode root, int target) {
    Deque<TreeNode> todo = new ArrayDeque<>();
    Deque<Integer> sums = new ArrayDeque<>();
    if (root != null) { todo.push(root); sums.push(root.value); }             //@ begin
    while (!todo.isEmpty()) {
      TreeNode node = todo.pop(), left = node.left, right = node.right;       //@ take
      int sum = sums.pop();                                                   //@ take
      if (left == null && right == null && sum == target) return true;        //@ leaf out
      if (right != null) { todo.push(right); sums.push(sum + right.value); }  //@ push
      if (left != null) { todo.push(left); sums.push(sum + left.value); }     //@ push
    }
    return false;                                                             //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

bool hasPathWithSum(TreeNode* root, int target) {
  vector<pair<TreeNode*, int>> todo;
  if (root) todo.push_back({root, root->value});             //@ begin
  while (!todo.empty()) {
    auto [node, sum] = todo.back();                          //@ take
    todo.pop_back();                                         //@ take
    TreeNode *left = node->left, *right = node->right;
    if (!left && !right && sum == target) return true;       //@ leaf out
    if (right) todo.push_back({right, sum + right->value});  //@ push
    if (left) todo.push_back({left, sum + left->value});     //@ push
  }
  return false;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Is content with any chamber, not only a leaf',
      js: `
function hasPathWithSum(root, target) {
  if (!root) return false;
  const rest = target - root.value;
  return rest === 0 || hasPathWithSum(root.left, rest) || hasPathWithSum(root.right, rest);
}
`,
    },
    {
      name: 'Takes a missing passage for an exit',
      js: `
function hasPathWithSum(root, target) {
  if (!root) return target === 0;
  const rest = target - root.value;
  return hasPathWithSum(root.left, rest) || hasPathWithSum(root.right, rest);
}
`,
    },
    {
      name: 'Turns round as soon as there are more coins than wanted',
      js: `
function hasPathWithSum(root, target) {
  if (!root || root.value > target) return false;
  const rest = target - root.value;
  if (!root.left && !root.right) return rest === 0;
  return hasPathWithSum(root.left, rest) || hasPathWithSum(root.right, rest);
}
`,
    },
    {
      name: 'Looks only at the richer of two passages',
      js: `
function hasPathWithSum(root, target) {
  let sum = 0;
  for (let node = root; node;) {
    sum += node.value;
    const { left, right } = node;
    if (!left && !right) return sum === target;
    node = !left || (right && right.value > left.value) ? right : left;
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the way has to end at a leaf', text: 'The sum may be right somewhere in the middle. As long as a passage goes on, this is no way out. Check both: nothing is missing, and there are no children.', wrong: 'Is content with any chamber, not only a leaf', shows: { root: [1, 2], target: 1 } },
    { title: 'Testing for the end at a gap', text: 'If the test stands at `null`, a chamber with a single child passes it on its empty side, although it is no leaf. An empty tree with target 0 would give `true` as well.', wrong: 'Takes a missing passage for an exit', shows: { root: [5, 1], target: 5 } },
    { title: 'Giving up too early', text: 'Stopping once the sum is above the target only works if no value is negative. Here a later chamber can take the surplus away.', wrong: 'Turns round as soon as there are more coins than wanted', shows: { root: [9, -4], target: 5 } },
    { title: 'Deciding for one side', text: 'Neither the values nor the sizes of the children tell which side leads to the target. Both have to be asked, the second one only if the first says no.', wrong: 'Looks only at the richer of two passages', shows: { root: [1, 2, 3], target: 3 } },
    { title: 'Sharing one sum between both sides', text: 'If the sum is kept in one variable for all calls, the values of the left side are still in it when the right side begins. Hand the number on as an argument, or take the value off again on the way back.' },
  ],
  questions: [
    { q: 'Why subtract instead of adding up?', a: 'Then one number is enough. When adding you have to pass on both the sum so far and the target. It is the same calculation, and the comparison at the end is with 0.' },
    { q: 'How do you find all ways that fit, not only whether there is one?', a: 'Keep the list from the first way next to the remainder from the second. At a leaf with remainder 0 copy the list into the answer. And do not stop after the first hit.' },
    { q: 'What if the way may begin and end anywhere?', a: 'Then a chamber needs to know the sums of all ways that end above it. Count the sums from the root in a hash map, as with subarrays of a given sum, and one walk is enough. When you go back up from a chamber, take its sum off the count again, or side passages count as well.' },
    { q: 'Can a search tree or sorted values save work?', a: 'Hardly. An order between left and right says something about single values, not about sums. Without negative values you can at least turn round once the sum is too large.' },
  ],
  related: ['best-path-in-a-tree', 'depth-of-a-binary-tree'],
}
