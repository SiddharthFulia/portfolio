// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// Departments one below the other, at most 480, and below the last one the rest in full levels.
function deep(n, value) {
  const long = n < 4 ? n : Math.min(480, n >> 1), cells = [value(0)]
  for (let i = 1; i < long; i++) cells.push(value(i), null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push(value(i))
  return cells
}
const line = (n, v) => [v, ...Array.from({ length: 2 * n - 3 }, (_, i) => (i % 2 ? null : v))]
const written = (numbers) => numbers.map((x, i) => (i === 0 ? `${x}` : x < 0 ? `- ${-x}` : `+ ${x}`)).join(' ')
const less = (a, b) => (b < 0 ? `${a} + ${-b}` : `${a} - ${b}`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

export default {
  rank: 474,
  title: 'Count downward ways with a given sum',
  known: ['prefix sums with a hash map'],
  also: ['path sum iii', 'paths in a tree that sum to k', 'number of downward paths with sum'],
  level: 'medium',
  sections: ['hashing', 'tree-techniques'],
  tags: ['tree', 'prefix sums', 'hash map', 'depth-first search', 'counting'],
  topics: ['trees', 'hash-tables'],
  about: 'Profits and losses hang in a tree of departments. How many lines from a boss down to somebody below come to exactly k?',

  task: [
    'A firm is a binary tree: at the top the management, and below each department at most two others. The value of a node is the result of this month, a profit or a loss.',
    'A **line** begins at any department and goes down from each one to one right below it. It may end anywhere and may be a single department, but it never goes up again. Return how many lines have a sum of exactly `target`. Without any department there are 0. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'countLines',
    takes: {
      root: { type: 'tree', label: 'Results of the departments', min: -1000, max: 1000, least: 0, upTo: 50000, most: 11 },
      target: { type: 'int', label: 'Sum of a line', min: -500000, max: 500000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { root: [5, -1, 4, 6, 1, -3, 2, null, null, null, null, 3], target: 4 }, out: 3, why: 'The lines are 5 - 1, the 4 alone, and 4 - 3 + 3. The last one begins with the second and goes on.' },
    { in: { root: [0, 0, 0], target: 0 }, out: 5, why: 'Each of the three departments alone, and the management with the one on the left or the one on the right.' },
    { in: { root: [1, 2, 3], target: 6 }, out: 0, why: '2 + 1 + 3 would be 6, but this way goes up and then down again. That is no line.' },
  ],
  limits: [
    { is: '0 to 50,000 departments', so: 'Every department can be the beginning of many lines. Walking down from each one again takes up to 24 million steps in the tests.' },
    { is: 'At most 500 levels', so: 'A line has 500 departments at most, and a recursion never has more open calls than that.', met: ({ root }) => levels(root) === 500 },
    { is: 'Each result between -1,000 and 1,000', so: 'A sum can fall again. A line that has reached the target may leave it and come back to it further down.' },
    { is: 'A target between -500,000 and 500,000', so: 'That is all a line of 500 departments can reach, and it fits into 32 bits.' },
  ],
  hints: [
    'Every line has exactly one lowest department. Suppose you stand there. Between which places above you can the line begin?',
    'Add up all results from the top down to you. If you take off the sum down to some place above, what is left over?',
    'You want to know how often a certain sum has occurred on the way from the top to you. A map can tell in one step. But which sums have to disappear when you go back up?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'results of the departments' } },
    *steps({ root: cells, target }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars: { target, ...vars }, tree: { cells, tone } })
      yield draw(`Eight departments with profits and losses. Count the lines that come to exactly ${target}.`, { now: [0] })
      yield draw('5 - 1 = 4. This line begins at the top and ends one level below. That is the first one.', { good: [0, 1] }, { count: 1 })
      yield draw('The 4 alone is a line as well. It begins and ends in the middle of the tree.', { good: [2] }, { count: 2 })
      yield draw('4 - 3 + 3 = 4 is the third one. It contains the second line, and both count.', { good: [2, 5, 11] }, { count: 3 })
      yield draw('1 - 1 + 5 - 3 + 2 would be 4, but these departments do not hang below each other. A line only goes down.', { bad: [4, 1, 0, 5, 6] }, { count: 3 })
      yield draw('6 - 1 goes up from the 6 and does not count either. The answer is the number of lines: 3.', { bad: [3, 1] }, { count: 3 })
    },
  },
  hidden: [
    { name: 'No department', in: { root: [], target: 0 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One department that fits', in: { root: [7], target: 7 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One department, target 0', in: { root: [7], target: 0 }, breaks: 'Code that enters the sum before asking.', catches: ['Enters the sum before asking'] },
    { name: 'The line hangs in the middle', in: { root: [10, 5, -3, 3, 2, null, 11, 3, -2, null, 1], target: 8 }, breaks: 'Code that counts only lines that begin at the top.', catches: ['Counts only lines that begin at the top'] },
    { name: 'Same sum on both sides', in: { root: [2, 3, 3, 1, 4, 4, 1], target: 4 }, breaks: 'Code that leaves the sums of finished branches in the map.', catches: ['Counts only lines that begin at the top', 'Leaves the sums of finished branches in the map'] },
    { name: 'Comes back to the target', in: { root: [3, 2, null, -2, null, 0, null, 1, -1], target: 3 }, breaks: 'Code that stops a line as soon as it hits the target.', catches: ['Stops a line as soon as it hits the target'] },
    { name: 'Losses only', in: { root: [-2, null, -3, -1, -2], target: -5 }, breaks: 'Code that counts only lines that begin at the top.', catches: ['Counts only lines that begin at the top'] },
    { name: '500 levels with 0', in: { root: line(500, 0), target: 0 }, breaks: 'Code that enters the sum before asking, or that stops a line as soon as it hits the target.', catches: ['Counts only lines that begin at the top', 'Stops a line as soon as it hits the target', 'Enters the sum before asking'] },
    { name: '500 levels with 1,000', in: { root: line(500, 1000), target: 500000 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: '500 levels with -1,000', in: { root: line(500, -1000), target: -500000 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that leaves the sums of finished branches in the map, or that stops a line as soon as it hits the target.', catches: ['Counts only lines that begin at the top', 'Leaves the sums of finished branches in the map', 'Stops a line as soon as it hits the target'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Walk down from every department” runs out of time here in Python.', catches: ['Counts only lines that begin at the top', 'Leaves the sums of finished branches in the map', 'Stops a line as soon as it hits the target'], near: ['every-start'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, n > 11 ? -9 : -4, n > 11 ? 9 : 5), target: r.int(-2, 5) }),
  worst: (n) => ({ root: deep(n, (i) => ((i * 5) % 7) - 3), target: 3 }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk down from every department',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'Every department is visited once for itself and once for each one above it, so up to h times in a tree with h levels.',
      idea: [
        'Choose a department as the beginning of a line. Walk down from it into all directions and add up on the way. Each time the sum is exactly the target, one more line is found. Go on after a hit, the sum may come back.',
        'Then do the same with the next department as the beginning, until each one had its turn.',
      ],
      right: 'A line is fixed by its beginning and its end, because there is only one way down from one to the other. The outer walk chooses each beginning once, and the inner one passes each end below it once. So every line is added up exactly once.',
      use: 'For small trees or as a check for the fast way. In a tree with few levels it is quick enough, because h is small then.',
      views: { tree: { type: 'tree', label: 'the firm, below: sum from the beginning' } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells)
        let count = 0, looks = 0
        const draw = (at, say, tone, notes = {}) => ({ at, say, vars: { target, found: count, visits: looks }, tree: { cells, tone, notes } })
        if (!cells.length) { yield draw('empty', 'There is no department, so there is no line: 0.', {}); return 0 }
        const order = []
        const list = (i) => { if (i === null) return; order.push(i); list(kids[i][0]); list(kids[i][1]) }
        list(0)
        for (const [n, start] of order.entries()) {
          function* down(i, before, way) {
            const sum = before + cells[i], here = [...way, i]
            looks++
            if (sum === target) count++
            const notes = {}
            let x = 0
            for (const k of here) { x += cells[k]; notes[k] = x }
            yield draw(i === start ? 'start' : 'add', i === start ? `${n ? 'Now' : 'First'} all lines that begin at ${cells[i]}. ${sum === target ? `It is ${target} alone: found.` : `Alone it is not ${target}.`}` : `${written(here.map((k) => cells[k]))} = ${sum}. ${sum === target ? 'That is the target: one more line.' : `Not ${target}.`}`, { kept: order.slice(0, n), ...(sum === target ? { good: here } : { pair: way, now: [i] }) }, notes)
            for (const k of kids[i]) if (k !== null) yield* down(k, sum, here)
          }
          yield* down(start, 0, [])
        }
        yield draw('next', `Every department was the beginning once. For ${order.length} departments that took ${looks} visits. Lines found: ${count}.`, { kept: order })
        return count
      },
      code: {
        python: `
def count_lines(root, target):
    def lines_from(node, rest):
        if not node:
            return 0
        rest -= node.value                              #@ add
        hit = 1 if rest == 0 else 0                     #@ add
        return hit + lines_from(node.left, rest) + lines_from(node.right, rest)

    if not root:
        return 0                                        #@ empty
    count = lines_from(root, target)                    #@ start
    count += count_lines(root.left, target)             #@ next
    count += count_lines(root.right, target)            #@ next
    return count
`,
        js: `
function linesFrom(node, rest) {
  if (!node) return 0;
  rest -= node.value;                                   //@ add
  const hit = rest === 0 ? 1 : 0;                       //@ add
  return hit + linesFrom(node.left, rest) + linesFrom(node.right, rest);
}

function countLines(root, target) {
  if (!root) return 0;                                  //@ empty
  let count = linesFrom(root, target);                  //@ start
  count += countLines(root.left, target);               //@ next
  count += countLines(root.right, target);              //@ next
  return count;
}
`,
        java: `
class Solution {
  static int linesFrom(TreeNode node, int rest) {
    if (node == null) return 0;
    rest -= node.value;                                 //@ add
    int hit = rest == 0 ? 1 : 0;                        //@ add
    return hit + linesFrom(node.left, rest) + linesFrom(node.right, rest);
  }

  static int countLines(TreeNode root, int target) {
    if (root == null) return 0;                         //@ empty
    int count = linesFrom(root, target);                //@ start
    count += countLines(root.left, target);             //@ next
    count += countLines(root.right, target);            //@ next
    return count;
  }
}
`,
        cpp: `
int linesFrom(TreeNode* node, int rest) {
  if (!node) return 0;
  rest -= node->value;                                  //@ add
  int hit = rest == 0 ? 1 : 0;                          //@ add
  return hit + linesFrom(node->left, rest) + linesFrom(node->right, rest);
}

int countLines(TreeNode* root, int target) {
  if (!root) return 0;                                  //@ empty
  int count = linesFrom(root, target);                  //@ start
  count += countLines(root->left, target);              //@ next
  count += countLines(root->right, target);             //@ next
  return count;
}
`,
      },
    },
    {
      id: 'look-back',
      name: 'At every department look back up the way',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'One walk through the tree, but at each of the n departments the way back to the top is added up again, over up to h levels.',
      idea: [
        'Turn the question round: how many lines **end** at this department? They all lie on the one way that leads from the top to it.',
        'So keep this way in a list during a single walk. At each department go backwards through the list and add up. Each sum that hits the target is a line that ends here. When you leave the department, take it off the list.',
      ],
      right: 'Each line has exactly one lowest department, so it is counted at that one and nowhere else. The line consists of the last entries of the way there, because nothing else hangs above this department. Going back through the whole list tries every possible beginning.',
      use: 'As the thought in between. It takes as long as the first way, but it asks the question that a map can answer at once.',
      views: { tree: { type: 'tree', label: 'the firm, blue: the way from the top' }, way: { type: 'row', label: 'way: from the top to here', index: false }, back: { type: 'row', label: 'sum from this place to here', index: false } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells), open = [], done = []
        let count = 0
        const draw = (at, say, tone, sums, mark) => ({ at, say, vars: { target, count }, tree: { cells, tone: { kept: done, pair: open, ...tone } }, way: { cells: open.map((i) => cells[i]), tone: mark }, back: { cells: sums, tone: sums.length ? mark : {} } })
        yield draw('begin', cells.length ? `Walk through the firm once and ask at each department: how many lines with ${target} end here?` : 'There is no department, so there is no line.', {}, [], {})
        function* walk(i) {
          open.push(i)
          const sums = []
          let x = 0
          for (let k = open.length - 1; k >= 0; k--) { x += cells[open[k]]; sums.unshift(x) }
          const hits = sums.map((s, k) => (s === target ? k : -1)).filter((k) => k >= 0)
          count += hits.length
          const first = hits.at(-1), green = hits.length ? open.slice(Math.min(...hits)) : []
          yield draw(['enter', 'back', ...(hits.length ? ['hit'] : [])], `Backwards from ${cells[i]} the sums are ${[...sums].reverse().join(', ')}. ${hits.length ? `${hits.length === 1 ? 'One line ends' : `${hits.length} lines end`} here${hits.length === 1 && open.length > 1 ? `: ${open.slice(first).map((k) => cells[k]).join(', ')}` : ''}.` : `None is ${target}.`}`, hits.length ? { good: green } : { now: [i] }, sums, { [hits.length ? 'good' : 'now']: hits.length ? hits : [open.length - 1] })
          const below = kids[i].filter((k) => k !== null)
          for (const k of below) yield* walk(k)
          yield draw('leave', `${below.length ? `All below ${cells[i]} is done` : `Nothing hangs below ${cells[i]}`}. Take it off the list and go back up.`, { now: [i] }, [], { gone: [open.length - 1] })
          open.pop()
          done.push(i)
        }
        if (cells.length) yield* walk(0)
        yield draw('end', `Every line was counted at its lowest department. There are ${count}.`, {}, [], {})
        return count
      },
      code: {
        python: `
def count_lines(root, target):
    way = []
    count = 0

    def walk(node):
        nonlocal count
        if not node:
            return
        way.append(node.value)             #@ enter
        total = 0
        for value in reversed(way):        #@ back
            total += value
            if total == target:            #@ back
                count += 1                 #@ hit
        walk(node.left)
        walk(node.right)
        way.pop()                          #@ leave

    walk(root)                             #@ begin
    return count                           #@ end
`,
        js: `
function countLines(root, target) {
  const way = [];
  let count = 0;
  function walk(node) {
    if (!node) return;
    way.push(node.value);                         //@ enter
    let sum = 0;
    for (let i = way.length - 1; i >= 0; i--) {   //@ back
      sum += way[i];
      if (sum === target) count++;                //@ back hit
    }
    walk(node.left);
    walk(node.right);
    way.pop();                                    //@ leave
  }
  walk(root);                                     //@ begin
  return count;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countLines(TreeNode root, int target) {
    return walk(root, target, new ArrayList<>());         //@ begin end
  }

  static int walk(TreeNode node, int target, List<Integer> way) {
    if (node == null) return 0;
    way.add(node.value);                                  //@ enter
    int count = 0, sum = 0;
    for (int i = way.size() - 1; i >= 0; i--) {           //@ back
      sum += way.get(i);
      if (sum == target) count++;                         //@ back hit
    }
    count += walk(node.left, target, way) + walk(node.right, target, way);
    way.remove(way.size() - 1);                           //@ leave
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int walk(TreeNode* node, int target, vector<int>& way) {
  if (!node) return 0;
  way.push_back(node->value);                             //@ enter
  int count = 0, sum = 0;
  for (int i = (int)way.size() - 1; i >= 0; i--) {        //@ back
    sum += way[i];
    if (sum == target) count++;                           //@ back hit
  }
  count += walk(node->left, target, way) + walk(node->right, target, way);
  way.pop_back();                                         //@ leave
  return count;
}

int countLines(TreeNode* root, int target) {
  vector<int> way;
  return walk(root, target, way);                         //@ begin end
}
`,
      },
    },
    {
      id: 'running-sums',
      name: 'Keep the running sums of the way in a map',
      time: 'O(n)', space: 'O(h)',
      cost: 'For each of the n departments three steps in a hash map: look up, enter, take back. The map only holds the sums of the current way, h at most and the 0.',
      idea: [
        'Let `sum` be everything from the top down to here. A line that ends here is what remains of it when you cut off an upper part. For the rest to be `target`, the upper part has to have the sum `sum - target`.',
        'So a map counts how often each running sum has occurred on the way. Look up `sum - target`, then enter your own sum. The 0 stands in the map from the beginning: it is the cut in front of the top, where nothing is cut off. On the way back take your sum out again.',
      ],
      right: 'Each cut above gives one line that ends here, and its sum is `sum` minus the running sum at the cut. So the lines with `target` are exactly the cuts with the running sum `sum - target`, and the map knows their number. That holds only if it contains the cuts of this very way. Sums from a side branch belong to departments that do not hang above, and that is why they are taken out before.',
      use: 'The way to go for large trees. The same thought counts stretches of a list with a given sum; the tree adds only the taking back.',
      views: { tree: { type: 'tree', label: 'the firm, below: running sum from the top' }, seen: { type: 'map', label: 'running sum, how often on this way' } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells), open = [], done = [], sums = {}, seen = new Map([[0, 1]]), past = []
        let count = 0, told = false
        const draw = (at, say, tone = {}, mark = {}, vars = {}) => ({ at, say, vars: { target, ...vars, count }, tree: { cells, tone: { kept: done, pair: open, ...tone }, notes: { ...sums } }, seen: { pairs: [...seen].filter(([, n]) => n > 0), tone: mark } })
        yield draw('begin', `Before the top the running sum is 0. It goes into the map once, for lines that begin at the top.`, {}, { now: [0] })
        function* walk(i, before) {
          const v = cells[i], sum = before + v, need = sum - target, n = seen.get(need) ?? 0
          sums[i] = sum
          const cuts = n ? [...(need === 0 ? [-1] : []), ...open.map((k, at) => (sums[k] === need ? at : -2)).filter((at) => at >= 0)] : []
          count += n
          const start = open.length ? `Down to ${v} the sum is ${sum}. Cut off ${need} above and ${target} is left.` : `Down to ${v} the sum is ${sum}. If you could cut off ${less(sum, target)} = ${need} above, ${target} would be left.`
          const named = [...open.slice(cuts[0] + 1), i].map((k) => cells[k]).join(', '), found = `The map has the ${need} ${times(n)}${n === 1 && named.length < 24 ? `: ${named} is a line` : ''}.`
          const old = open.length && past.includes(need) ? ` The ${need} of the finished branch is no longer in there.` : ''
          yield draw(['sum', 'ask'], `${start} ${n ? found : `No place above has the sum ${need}.`}${old}`, n ? { good: [...open.slice(Math.min(...cuts) + 1), i] } : { now: [i] }, n ? { good: [need] } : {}, { sum })
          past.push(sum)
          const below = kids[i].filter((k) => k !== null)
          if (!below.length) {
            yield draw(['put', 'leave'], `Nothing hangs below ${v}, so its ${sum} goes into the map and out again at once.`, { now: [i] }, {}, { sum })
            delete sums[i]
            done.push(i)
            return
          }
          open.push(i)
          seen.set(sum, (seen.get(sum) ?? 0) + 1)
          yield draw('put', `Enter ${sum}${seen.get(sum) > 1 ? `, now ${times(seen.get(sum))} on this way` : ''}. The departments below may cut off everything down to ${v}.`, { now: [i], pair: open.slice(0, -1) }, { now: [sum] }, { sum })
          for (const k of below) yield* walk(k, sum)
          open.pop()
          seen.set(sum, seen.get(sum) - 1)
          delete sums[i]
          done.push(i)
          yield draw('leave', `Leave ${v} and take its ${sum} out of the map. ${open.length ? (told ? 'It does not lie above the rest.' : 'What comes now does not hang below it, so nobody may cut there any more.') : 'Only the 0 is left.'}`, { now: [i] }, {}, { sum: before })
          told = true
        }
        if (cells.length) yield* walk(0, 0)
        yield draw('end', cells.length ? `Every department asked the map once. There ${count === 1 ? 'is 1 line' : `are ${count} lines`} with ${target}.` : 'No department, no line: 0.')
        return count
      },
      code: {
        python: `
def count_lines(root, target):
    seen = {0: 1}                                     #@ begin
    count = 0

    def walk(node, total):
        nonlocal count
        if not node:
            return
        total += node.value                           #@ sum
        count += seen.get(total - target, 0)          #@ ask
        seen[total] = seen.get(total, 0) + 1          #@ put
        walk(node.left, total)
        walk(node.right, total)
        seen[total] -= 1                              #@ leave

    walk(root, 0)
    return count                                      #@ end
`,
        js: `
function countLines(root, target) {
  const seen = new Map([[0, 1]]);                     //@ begin
  let count = 0;
  function walk(node, sum) {
    if (!node) return;
    sum += node.value;                                //@ sum
    count += seen.get(sum - target) ?? 0;             //@ ask
    seen.set(sum, (seen.get(sum) ?? 0) + 1);          //@ put
    walk(node.left, sum);
    walk(node.right, sum);
    seen.set(sum, seen.get(sum) - 1);                 //@ leave
  }
  walk(root, 0);
  return count;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countLines(TreeNode root, int target) {
    Map<Integer, Integer> seen = new HashMap<>();
    seen.put(0, 1);                                   //@ begin
    return walk(root, 0, target, seen);               //@ end
  }

  static int walk(TreeNode node, int sum, int target, Map<Integer, Integer> seen) {
    if (node == null) return 0;
    sum += node.value;                                //@ sum
    int count = seen.getOrDefault(sum - target, 0);   //@ ask
    seen.merge(sum, 1, Integer::sum);                 //@ put
    count += walk(node.left, sum, target, seen);
    count += walk(node.right, sum, target, seen);
    seen.merge(sum, -1, Integer::sum);                //@ leave
    return count;
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

int walk(TreeNode* node, int sum, int target, unordered_map<int, int>& seen) {
  if (!node) return 0;
  sum += node->value;                                 //@ sum
  auto cut = seen.find(sum - target);                 //@ ask
  int count = cut == seen.end() ? 0 : cut->second;    //@ ask
  seen[sum]++;                                        //@ put
  count += walk(node->left, sum, target, seen);
  count += walk(node->right, sum, target, seen);
  seen[sum]--;                                        //@ leave
  return count;
}

int countLines(TreeNode* root, int target) {
  unordered_map<int, int> seen{{0, 1}};               //@ begin
  return walk(root, 0, target, seen);                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only lines that begin at the top',
      js: `
function countLines(root, target) {
  if (!root) return 0;
  const rest = target - root.value;
  return (rest === 0 ? 1 : 0) + countLines(root.left, rest) + countLines(root.right, rest);
}
`,
    },
    {
      name: 'Leaves the sums of finished branches in the map',
      js: `
function countLines(root, target) {
  const seen = new Map([[0, 1]]);
  let count = 0;
  function walk(node, sum) {
    if (!node) return;
    sum += node.value;
    count += seen.get(sum - target) ?? 0;
    seen.set(sum, (seen.get(sum) ?? 0) + 1);
    walk(node.left, sum);
    walk(node.right, sum);
  }
  walk(root, 0);
  return count;
}
`,
    },
    {
      name: 'Stops a line as soon as it hits the target',
      js: `
function countLines(root, target) {
  const from = (node, rest) => {
    if (!node) return 0;
    if (node.value === rest) return 1;
    return from(node.left, rest - node.value) + from(node.right, rest - node.value);
  };
  if (!root) return 0;
  return from(root, target) + countLines(root.left, target) + countLines(root.right, target);
}
`,
    },
    {
      name: 'Enters the sum before asking',
      js: `
function countLines(root, target) {
  const seen = new Map([[0, 1]]);
  function walk(node, sum) {
    if (!node) return 0;
    sum += node.value;
    seen.set(sum, (seen.get(sum) ?? 0) + 1);
    const count = seen.get(sum - target) ?? 0;
    const below = walk(node.left, sum) + walk(node.right, sum);
    seen.set(sum, seen.get(sum) - 1);
    return count + below;
  }
  return walk(root, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning only at the top', text: 'A line may begin at any department. If you only follow the ways from the management down, you miss every line in the middle of the firm.', wrong: 'Counts only lines that begin at the top', shows: { root: [1, 4], target: 4 } },
    { title: 'Not taking the sums back', text: 'In a list nothing ever has to leave the map. In a tree the left branch is over when the right one begins, and a sum from there would build a line out of two departments that do not hang below each other.', wrong: 'Leaves the sums of finished branches in the map', shows: { root: [1, 2, 5], target: 3 } },
    { title: 'Turning back after a hit', text: 'With losses and zeros the sum can come to the target a second time further down. Count the hit and go on.', wrong: 'Stops a line as soon as it hits the target', shows: { root: [2, 0], target: 2 } },
    { title: 'Entering first, asking second', text: 'With target 0 every department would find its own sum and count a line without any department. Ask first, then enter.', wrong: 'Enters the sum before asking', shows: { root: [3], target: 0 } },
    { title: 'Forgetting the 0 in the empty map', text: 'Without this entry no line that begins at the top is ever found, because its cut lies in front of the first department.' },
  ],
  questions: [
    { q: 'Is this the same as counting stretches in a list?', a: 'On each single way from the top, yes. The tree has many such ways, and they share their upper parts. One walk with a map that is always brought back to the current way handles all of them together.' },
    { q: 'Can I give each branch a copy of the map instead?', a: 'Yes, and the result is right. But a copy of up to h entries at each department makes O(n · h) again. Taking one entry back costs one step.' },
    { q: 'How many lines can there be at most?', a: 'One for each pair of a department and one above it, or itself. If all results are 0 and the target is 0, all of them count. In a single chain of n that makes n · (n + 1) / 2.' },
    { q: 'What if a line may also go up and down again?', a: 'Then the highest point of the way joins two branches, and the map of one way is not enough. Trees with many children are cut at their middle for that, a technique called centroid decomposition.' },
  ],
  related: ['count-stretches-with-given-sum', 'does-a-path-to-a-leaf-have-this-sum', 'best-path-in-a-tree'],
}
