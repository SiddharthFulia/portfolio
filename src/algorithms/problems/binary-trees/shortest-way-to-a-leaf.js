// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// A slide without a fork: every basin has only a right tube.
const line = (n) => [1, ...Array.from({ length: 2 * n - 2 }, (_, i) => (i % 2 ? (i % 90) + 1 : null))]
const basins = (n) => `${n} ${n === 1 ? 'basin' : 'basins'}`

export default {
  rank: 471,
  title: 'Shortest way to a leaf',
  known: ['breadth-first search'],
  also: ['minimum depth of a binary tree', 'nearest leaf to the root', 'smallest depth of a tree'],
  level: 'easy',
  sections: ['shortest-paths'],
  tags: ['tree', 'recursion', 'depth-first search', 'breadth-first search', 'queue'],
  topics: ['trees', 'queues', 'graph-traversal'],
  about: 'A water slide forks on its way down and ends in several pools. How many basins does the shortest ride go through?',

  task: [
    'You stand at the top of a water slide, the `root` of a binary tree. From each basin at most two tubes lead further down. A basin without any tube below it is a pool where the ride is over: a **leaf** of the tree.',
    'Return how many basins the shortest ride goes through, the first and the last one included. The value of a basin is only the number painted on it. A slide without a single basin gives 0. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'shortestRide',
    takes: { root: { type: 'tree', label: 'Basins, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { root: [50, 30, 80, 20, 60, null, 90, 10, null, 40, 70, null, null, null, 15, 45, null, null, 75] }, out: 3, why: 'The ride 50, 80, 90 ends after three basins. The 80 has no left tube, but a right one, so the ride goes on there.' },
    { in: { root: [24, null, 17, null, 32] }, out: 3, why: 'There is no fork at all, so there is only one ride, and it goes through all three basins.' },
    { in: { root: [61, 18, 33, 87, 54] }, out: 2, why: 'You take the right tube at the 61, and the 33 is a pool already.' },
  ],
  limits: [
    { is: '0 to 100,000 basins', so: 'One look at each basin is quick enough. Writing down every ride from the top would repeat most of them.' },
    { is: 'At most 500 levels', so: 'A function that calls itself once per level has 500 open calls at most. Every language allows that.', met: ({ root }) => levels(root) === 500 },
    { is: 'Each value between -1,000 and 1,000', so: 'The values may repeat and say nothing about the way. Only the shape counts.', met: ({ root }) => root.includes(-1000) && root.includes(1000) },
  ],
  hints: [
    'When does a ride end? Look at a basin from which only one tube leads on, and ask yourself what you can do there.',
    'If you knew the shortest ride from each of the two basins below you, how would you get your own?',
    'Now think of water that runs down all tubes at the same speed. In which pool does it arrive first, and what do you know at that moment about all other pools?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the slide' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}) => ({ say, tree: { cells, tone } })
      yield draw('A slide with twelve basins. You start in the 50 at the top and choose a tube at every fork.', { now: [0] })
      yield draw('A ride is over in a basin without a tube below it. There are four of these pools: 90, 15, 45 and 75.', { pair: [6, 14, 15, 18] })
      yield draw('50, 80 is not a ride yet. The left side of 80 is empty, but a tube on the right goes on, and you have to take it.', { bad: [0, 2] })
      yield draw('On the left all rides are long. 50, 30, 20, 10, 15 has five basins, and it is not the one we want.', { bad: [0, 1, 3, 7, 14] })
      yield draw('The shortest one is 50, 80, 90. It goes through three basins, so the answer is 3.', { good: [0, 2, 6] })
    },
  },
  hidden: [
    { name: 'No basin', in: { root: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Only one basin', in: { root: [7] }, breaks: 'Code that counts the tubes, not the basins.', catches: ['Counts the tubes, not the basins'] },
    { name: 'Only left tubes', in: { root: [3, 2, null, 1, null, 9] }, breaks: 'Code that takes a missing tube for the end of a ride.', catches: ['Takes a missing tube for the end of a ride', 'Counts the tubes, not the basins'] },
    { name: 'All pools equally far', in: { root: [1, 2, 3, 4, 5, 6, 7] }, breaks: 'Code that counts the tubes, not the basins.', catches: ['Counts the tubes, not the basins'] },
    { name: 'The side with fewer basins is longer', in: { root: [1, 2, 3, 4, null, 5, 6, 7, null, 8, 9] }, breaks: 'Code that always takes the side with fewer basins.', catches: ['Takes a missing tube for the end of a ride', 'Gives the longest ride', 'Counts the tubes, not the basins', 'Always takes the side with fewer basins'] },
    { name: 'Fewer basins, but no pool near', in: { root: [9, 5, 4, null, 6, 7, 8, 3, null, null, null, 2, 1, 1, 1] }, breaks: 'Code that gives the longest ride.', catches: ['Takes a missing tube for the end of a ride', 'Gives the longest ride', 'Counts the tubes, not the basins', 'Always takes the side with fewer basins'] },
    { name: 'As many basins on both sides', in: { root: [4, 3, 8, null, 5, 6, 7, 9] }, breaks: 'Code that always takes the side with fewer basins. Here both sides have three, and only one of them is short.', catches: ['Always takes the side with fewer basins'] },
    { name: 'Equal numbers on all basins', in: { root: [2, 2, 2, 2, null, null, 2, 2, 2] }, breaks: 'Code that gives the longest ride, or that takes a missing tube for the end of a ride.', catches: ['Takes a missing tube for the end of a ride', 'Gives the longest ride', 'Counts the tubes, not the basins'] },
    { name: 'Smallest and largest numbers', in: { root: [-1000, 1000, 0, null, 5, 3] }, breaks: 'Code that takes a missing tube for the end of a ride.', catches: ['Takes a missing tube for the end of a ride', 'Counts the tubes, not the basins'] },
    { name: 'One ride with 500 basins', in: { root: line(500) }, breaks: 'Code that counts the tubes, not the basins.', catches: ['Takes a missing tube for the end of a ride', 'Counts the tubes, not the basins'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that gives the longest ride, or that takes a missing tube for the end of a ride.', catches: ['Takes a missing tube for the end of a ride', 'Gives the longest ride', 'Counts the tubes, not the basins'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that gives the longest ride.', catches: ['Gives the longest ride', 'Counts the tubes, not the basins'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 1, 60) }),
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => (i % 90) + 1) }),

  approaches: [
    {
      id: 'both-sides',
      name: 'Ask both sides for their shortest ride',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each of the n basins is asked once. While you wait for an answer, one call is open for each of the h levels above.',
      idea: [
        'Let every basin answer the question for itself: how many basins has the shortest ride that begins here? A pool answers 1.',
        'Any other basin first asks the basins right below it. If there are two, it takes the smaller answer and adds itself. If there is only one, there is nothing to choose: it takes that answer and adds itself.',
      ],
      right: 'A ride from a basin that is no pool goes on through one of its tubes. The rest of it is a ride from the basin below, and the shortest rest makes the shortest ride. With one tube all rides go through it. So each answer is right if the answers below it are right, and for the pools they are.',
      use: 'Short to write and fine for trees of any normal shape. It always looks at the whole tree, also when a pool is right below the start.',
      views: { tree: { type: 'tree', label: 'the slide, below: shortest ride from there' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), open = [], done = [], notes = {}
        let told = false
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: { cells, tone: { pair: open, kept: done, ...tone }, notes: { ...notes } } })
        if (!cells.length) { yield draw('empty', 'There is no basin, so no ride either: 0.'); return 0 }
        function* ask(i) {
          const below = kids[i].filter((k) => k !== null), v = cells[i], only = kids[i][0] === null ? 'one' : 'other'
          const answer = function* (n, at, say, vars) { notes[i] = n; yield draw(at, say, { now: [i] }, vars); done.push(i); return n }
          if (!below.length) return yield* answer(1, 'leaf', `No tube leads on from ${v}. It is a pool, so the ride from here has 1 basin.`)
          if (below.length === 1) { yield draw(only, `From ${v} only one tube leads on, to ${cells[below[0]]}. ${told ? 'Ask there.' : 'The empty side is not the end of a ride, so ask only there.'}`, { now: [i] }); told = true }
          else yield draw('down', i ? `From ${v} two tubes lead on. Ask both basins below it.` : `How long is the shortest ride from ${v}? Two tubes lead on, so ask ${cells[below[0]]} and ${cells[below[1]]} the same question.`, { now: [i] })
          open.push(i)
          const found = []
          for (const k of below) found.push(yield* ask(k))
          open.pop()
          if (below.length === 1) return yield* answer(found[0] + 1, only, `${cells[below[0]]} says ${found[0]}. ${v} has no other tube, so it takes that and adds itself: ${found[0]} + 1 = ${found[0] + 1}.`)
          const [left, right] = found, best = Math.min(left, right)
          return yield* answer(best + 1, 'both', `${left === right ? `Both sides below ${v} say ${left}` : `Below ${v} the left side says ${left}, the right side ${right}. The smaller one counts`}: ${best} + 1 = ${best + 1}.`, { left, right })
        }
        return yield* ask(0)
      },
      code: {
        python: `
def shortest_ride(root):
    if not root:
        return 0                              #@ empty
    if not root.left and not root.right:
        return 1                              #@ leaf
    if not root.left:
        return shortest_ride(root.right) + 1  #@ one
    if not root.right:
        return shortest_ride(root.left) + 1   #@ other
    left = shortest_ride(root.left)           #@ down
    right = shortest_ride(root.right)         #@ down
    return min(left, right) + 1               #@ both
`,
        js: `
function shortestRide(root) {
  if (!root) return 0;                                 //@ empty
  if (!root.left && !root.right) return 1;             //@ leaf
  if (!root.left) return shortestRide(root.right) + 1; //@ one
  if (!root.right) return shortestRide(root.left) + 1; //@ other
  const left = shortestRide(root.left);                //@ down
  const right = shortestRide(root.right);              //@ down
  return Math.min(left, right) + 1;                    //@ both
}
`,
        java: `
class Solution {
  static int shortestRide(TreeNode root) {
    if (root == null) return 0;                                //@ empty
    if (root.left == null && root.right == null) return 1;     //@ leaf
    if (root.left == null) return shortestRide(root.right) + 1; //@ one
    if (root.right == null) return shortestRide(root.left) + 1;   //@ other
    int left = shortestRide(root.left);                        //@ down
    int right = shortestRide(root.right);                      //@ down
    return Math.min(left, right) + 1;                          //@ both
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int shortestRide(TreeNode* root) {
  if (!root) return 0;                                   //@ empty
  if (!root->left && !root->right) return 1;             //@ leaf
  if (!root->left) return shortestRide(root->right) + 1; //@ one
  if (!root->right) return shortestRide(root->left) + 1; //@ other
  int left = shortestRide(root->left);                   //@ down
  int right = shortestRide(root->right);                 //@ down
  return min(left, right) + 1;                           //@ both
}
`,
      },
    },
    {
      id: 'nearest-first',
      name: 'Go down level by level, stop at the first pool',
      time: 'O(n)', space: 'O(n)',
      cost: 'In the worst case all pools lie at the bottom, then most of the n basins are looked at. With a pool near the top it is over after a few. The list holds one level, up to half of all basins.',
      idea: [
        'Follow all rides at the same time, one basin per round. The first round holds the top basin alone, the next one all basins right below it, and so on.',
        'Look at each basin of the round. The first one without a tube below it ends the search, and the number of rounds is the answer. If there is none, collect the basins below for the next round.',
      ],
      right: 'After round 3 every basin at the end of a way through three basins has been looked at. So a pool that turns up in round 3 is at the end of a ride with 3 basins, and no shorter ride exists, because its pool would have turned up in an earlier round. What lies further down can only be longer.',
      use: 'Whenever the nearest thing is wanted: it stops as soon as it is found, however large the rest of the tree is.',
      views: { tree: { type: 'tree', label: 'the slide, blue: the basins of this round' }, level: { type: 'row', label: 'this round', index: false }, next: { type: 'row', label: 'next round', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = []
        let level = cells.length ? [0] : [], next = [], count = 0
        const row = (list, tone = {}) => ({ cells: list.map((i) => cells[i]), tone })
        const draw = (at, say, tone = {}, spot = -1, look = 'now') => ({ at, say, vars: { basins: count }, tree: { cells, tone: { kept: done, pair: level.filter((i) => !done.includes(i)), ...tone } }, level: row(level, { pair: level.map((_, k) => k).filter((k) => k > spot), ...(spot < 0 ? {} : { [look]: [spot] }) }), next: row(next) })
        yield draw('begin', cells.length ? `Let water run down all tubes at once. In the first round it fills only the ${cells[0]} at the top.` : 'There is no basin where a ride could begin.')
        while (level.length) {
          count++
          yield draw('level', `Round ${count}: a ride that ends now has ${basins(count)}. ${level.length > 4 ? `Is one of these ${level.length} basins a pool?` : `Is ${level.map((i) => cells[i]).join(', ').replace(/, (?=[^,]*$)/, ' or ')} a pool?`}`)
          for (const [spot, i] of level.entries()) {
            const below = kids[i].filter((k) => k !== null)
            if (!below.length) {
              const way = [i], rest = cells.map((v, k) => v !== null && !done.includes(k) && !level.includes(k) ? k : -1).filter((k) => k > 0)
              while (way[0] !== 0) way.unshift(kids.findIndex((k) => k.includes(way[0])))
              yield draw('leaf', `${cells[i]} is a pool, the first one of all. Every other pool is as far or farther, so the answer is ${count}.${rest.length > 1 ? ` The ${rest.length} basins further down need no look.` : ''}`, { good: way, gone: rest }, spot, 'good')
              return count
            }
            next.push(...below)
            yield draw('put', `${cells[i]} is no pool. ${below.length === 2 ? `${cells[below[0]]} and ${cells[below[1]]} come` : `${cells[below[0]]} comes`} into the next round.`, { now: [i] }, spot)
            done.push(i)
          }
          level = next; next = []
        }
        yield draw('empty', 'Without a basin the answer is 0.')
        return 0
      },
      code: {
        python: `
def shortest_ride(root):
    level = [root] if root else []                 #@ begin
    basins = 0
    while level:
        basins += 1                                #@ level
        following = []
        for node in level:
            if not node.left and not node.right:
                return basins                      #@ leaf
            if node.left:                          #@ put
                following.append(node.left)        #@ put
            if node.right:                         #@ put
                following.append(node.right)       #@ put
        level = following
    return 0                                       #@ empty
`,
        js: `
function shortestRide(root) {
  let level = root ? [root] : [];                  //@ begin
  let basins = 0;
  while (level.length > 0) {
    basins++;                                      //@ level
    const next = [];
    for (const node of level) {
      if (!node.left && !node.right) return basins; //@ leaf
      if (node.left) next.push(node.left);         //@ put
      if (node.right) next.push(node.right);       //@ put
    }
    level = next;
  }
  return 0;                                        //@ empty
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestRide(TreeNode root) {
    List<TreeNode> level = new ArrayList<>();
    if (root != null) level.add(root);                          //@ begin
    int basins = 0;
    while (!level.isEmpty()) {
      basins++;                                                 //@ level
      List<TreeNode> next = new ArrayList<>();
      for (TreeNode node : level) {
        if (node.left == null && node.right == null) return basins; //@ leaf
        if (node.left != null) next.add(node.left);             //@ put
        if (node.right != null) next.add(node.right);           //@ put
      }
      level = next;
    }
    return 0;                                                   //@ empty
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestRide(TreeNode* root) {
  vector<TreeNode*> level;
  if (root) level.push_back(root);                   //@ begin
  int basins = 0;
  while (!level.empty()) {
    basins++;                                        //@ level
    vector<TreeNode*> next;
    for (TreeNode* node : level) {
      if (!node->left && !node->right) return basins; //@ leaf
      if (node->left) next.push_back(node->left);    //@ put
      if (node->right) next.push_back(node->right);  //@ put
    }
    level = next;
  }
  return 0;                                          //@ empty
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes a missing tube for the end of a ride',
      js: `
function shortestRide(root) {
  if (!root) return 0;
  return Math.min(shortestRide(root.left), shortestRide(root.right)) + 1;
}
`,
    },
    {
      name: 'Gives the longest ride',
      js: `
function shortestRide(root) {
  if (!root) return 0;
  return Math.max(shortestRide(root.left), shortestRide(root.right)) + 1;
}
`,
    },
    {
      name: 'Counts the tubes, not the basins',
      js: `
function shortestRide(root) {
  if (!root || (!root.left && !root.right)) return 0;
  if (!root.left) return shortestRide(root.right) + 1;
  if (!root.right) return shortestRide(root.left) + 1;
  return Math.min(shortestRide(root.left), shortestRide(root.right)) + 1;
}
`,
    },
    {
      name: 'Always takes the side with fewer basins',
      js: `
function shortestRide(root) {
  const size = (node) => (node ? size(node.left) + size(node.right) + 1 : 0);
  let count = 0;
  for (let node = root; node; count++) {
    if (!node.left || !node.right) node = node.left || node.right;
    else node = size(node.right) < size(node.left) ? node.right : node.left;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a missing tube for the end', text: 'If you write the smaller of both sides plus 1 without a second thought, an empty side counts as a ride with 0 basins. The way then ends at the first basin with a single tube, although it goes on there.', wrong: 'Takes a missing tube for the end of a ride', shows: { root: [1, 2] } },
    { title: 'Copying the solution for the longest way', text: 'For the depth of a tree you may ignore missing sides, because the larger number wins anyway. Here the smaller one wins, so changing `max` into `min` is not enough.', wrong: 'Gives the longest ride', shows: { root: [1, 2, 3, 4, null, null, 5, 6] } },
    { title: 'Counting the steps between the basins', text: 'A ride through three basins uses only two tubes. The first basin counts as well, so a slide that is nothing but one pool gives 1.', wrong: 'Counts the tubes, not the basins', shows: { root: [8] } },
    { title: 'Following the smaller side', text: 'Few basins do not mean a short ride: three of them can hang below each other. In the example the left side is three basins in a row. The right side has four, but its pool 5 lies one level higher.', wrong: 'Always takes the side with fewer basins', shows: { root: [1, 2, 3, 4, null, 5, 6, 7, null, null, null, 8] } },
  ],
  questions: [
    { q: 'Why is this harder than the depth of a tree?', a: 'It is not much harder, but it has a trap. A missing child has the depth 0, and with the largest value a 0 never wins. With the smallest value it always does. So a node with one child needs a rule of its own.' },
    { q: 'Which of the two ways is quicker?', a: 'Both are O(n) if all leaves lie at the bottom. If one leaf is near the root, going level by level is far ahead: it stops there, while the recursion still walks through everything else.' },
    { q: 'Can the recursion stop early as well?', a: 'Partly. You can hand down the best length found so far and turn back when the way is already as long. It still may walk down a long branch first, before it finds the short one.' },
    { q: 'What if I want the way itself?', a: 'Keep for each node the one you came from. At the first leaf go back from node to node until you reach the root, and turn the list around.' },
  ],
  related: ['depth-of-a-binary-tree', 'level-order-of-a-tree', 'is-the-tree-balanced'],
}
