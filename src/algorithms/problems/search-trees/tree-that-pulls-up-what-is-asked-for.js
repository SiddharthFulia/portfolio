const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// The way back: a tree as a list, level by level
const levels = (cells, kids, root) => {
  const out = [], waiting = [root]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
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
// All that hangs below the root, drawn. notes and tone name the places in `cells`.
const draw = (cells, kids, root, tone = {}, notes = null) => {
  const all = root === null ? [] : [root]
  for (const i of all) all.push(...kids[i].filter((k) => k !== null))
  const place = new Map(all.map((i, k) => [i, k]))
  return {
    cells: all.map((i) => cells[i]), kids: all.map((i) => kids[i].map((k) => (k === null ? null : place.get(k)))), root: all.length ? 0 : [],
    notes: notes ? Object.fromEntries(all.map((i, k) => [k, `${notes[i]}`])) : {},
    tone: Object.fromEntries(Object.entries(tone).map(([t, is]) => [t, is.filter((i) => place.has(i)).map((i) => place.get(i))])),
  }
}
// The way from the root down to a number, or to the last node if it is missing
const wayTo = (cells, kids, root, number) => {
  const way = []
  for (let i = root; i !== null; i = kids[i][number < cells[i] ? 0 : 1]) { way.push(i); if (cells[i] === number) break }
  return way
}
// Distinct numbers from 1 to 1,000,000, both ends among them
const spread = (n) => range(0, n).map((i) => 1 + Math.floor((i * 999999) / Math.max(1, n - 1)))
// The numbers in order, and for each the question that asked for it last. Without a question: 0, -1, -2 by the place at the beginning.
const lastOf = (cells, asked, watch = () => {}) => {
  const places = cells.filter((v) => v !== null), numbers = [...places].sort((a, b) => a - b), last = numbers.map((v) => 0 - places.indexOf(v))
  asked.forEach((number, q) => {
    let i = numbers.findIndex((v) => v >= number)
    if (i < 0) i = numbers.length
    const missing = numbers[i] !== number, before = missing && (i === numbers.length || (i > 0 && last[i - 1] < last[i])), around = [i - 1, i].filter((k) => k >= 0 && k < numbers.length)
    if (before) i--
    const was = [...last]
    last[i] = q + 1
    watch({ number, q: q + 1, i, missing, before, around, was, last: [...last] })
  })
  return { numbers, last }
}

export default {
  rank: 13018,
  title: 'Tree that pulls up what is asked for',
  known: ['move to root', 'Cartesian tree'],
  also: ['self-adjusting search tree', 'move-to-root heuristic', 'treap by access time'],
  level: 'very hard',
  sections: ['binary-trees', 'design'],
  parts: { 'search-trees': 'balanced-trees' },
  tags: ['tree', 'stack', 'simulation', 'binary search'],
  topics: ['balanced-trees', 'bst', 'trees'],
  about: 'In this search tree everything that is asked for is turned up to the top. What does the tree look like after 200,000 questions?',

  task: [
    'A pharmacy keeps the numbers of its medicines in a search tree, smaller ones on the left, larger ones on the right. What somebody has asked for is often wanted again soon, so it is pulled up to the top.',
    'For each number in `asked` go down from the root as usual. Then turn up the node that was found: it changes places with the node right above it, again and again, until it is the root. In each turn the branch that lies between the two in order changes over to the node that goes down. If the number is not in the tree, pull up the last node on the way down instead.',
    'Return the tree after all questions. It is listed level by level, and `null` is an empty place.',
  ],
  call: {
    name: 'pullUp',
    takes: {
      root: { type: 'tree', label: 'Medicines, level by level', min: 1, max: 1000000, least: 1, upTo: 100000, most: 12 },
      asked: { type: 'int[]', label: 'Numbers that are asked for', min: 1, max: 1000000, least: 1, upTo: 200000, most: 6 },
    },
    gives: 'tree',
    valid({ root }) {
      const kids = kidsOf(root), waiting = [[0, 0, Infinity]]
      for (const [i, low, high] of waiting) {
        if (root[i] <= low || root[i] >= high) return `This is no search tree, ${root[i]} stands in the wrong place. Smaller numbers belong on the left, larger ones on the right, and no number comes twice.`
        const [l, r] = kids[i]
        if (l !== null) waiting.push([l, low, root[i]])
        if (r !== null) waiting.push([r, root[i], high])
      }
    },
  },
  examples: [
    { in: { root: [46, 21, 73, 9, 34, 60, 88], asked: [34, 65, 9] }, out: [9, null, 60, 34, 73, 21, 46, null, 88], why: 'First 34 is turned up twice, over 21 and over 46. 65 is missing, and the way down ends at 60, so 60 goes to the top. 9 is the last one and ends as the root.' },
    { in: { root: [5, 2, 9], asked: [9, 2, 9] }, out: [9, 2, null, null, 5], why: '9 comes up, then 2, then 9 again. At the end 2 hangs on the left of 9, and 5 between the two.' },
    { in: { root: [70, 60, null, 50, null, 40, null, 30], asked: [30] }, out: [30, null, 70, 60, null, 50, null, 40], why: '30 is turned over 40, 50, 60 and 70, one after the other. Each of them goes down by one level, and the chain is as long as before.' },
  ],
  limits: [
    { is: '1 to 100,000 medicines', so: 'The tree may be a single chain. Then recursion from node to node goes too deep.' },
    { is: '1 to 200,000 questions', so: 'If each of them walks along a chain of 100,000 nodes, that makes 20 billion steps.' },
    { is: 'Numbers from 1 to 1,000,000, each at most once in the tree', met: ({ root }) => root.includes(1) && root.includes(1000000) },
  ],
  hints: [
    'Take two nodes, one somewhere below the other. Which questions can change that? And when is a question so old that nothing of it can be seen any more?',
    'At every moment a node was asked for later than all nodes below it. So how much do you have to know about each number to draw the tree at the end?',
    'For a missing number the way ends at its neighbour on the left or on the right, whichever stands lower. You can tell which one without the tree.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the medicines' } },
    *steps({ root: cells }) {
      const kids = kidsOf(cells), at = (v) => cells.indexOf(v), [x, y] = [at(34), at(60)]
      const turn = (low, high) => { const s = kids[high][0] === low || cells[low] < cells[high] ? 0 : 1; kids[high][s] = kids[low][1 - s]; kids[low][1 - s] = high }
      yield { say: 'Seven medicines. Somebody asks for 34, and the way down goes over 46 and 21.', tree: draw(cells, kids, 0, { now: [0, at(21), x] }) }
      turn(x, at(21)); kids[0][0] = x
      yield { say: '34 changes places with 21. Now it is one level higher, and 21 hangs on its left.', tree: draw(cells, kids, 0, { now: [x], pair: [at(21)] }) }
      turn(x, 0)
      yield { say: 'It changes places with 46 as well. 34 is the root, and the question is done.', tree: draw(cells, kids, x, { good: [x], pair: [0] }) }
      yield { say: '65 is not there. The way down ends at 60, so 60 is pulled up instead.', tree: draw(cells, kids, x, { now: [x, 0, at(73)], bad: [y] }) }
      turn(y, at(73)); turn(y, 0); turn(y, x)
      yield { say: 'After three turns 60 is the root. 46 lay between 34 and 60, so it changed over to 34.', tree: draw(cells, kids, y, { good: [y], pair: [x], kept: [0] }) }
      const z = at(9)
      turn(z, at(21)); turn(z, x); turn(z, y)
      yield { say: 'At last 9 is asked for and goes to the top. This tree is the answer.', tree: draw(cells, kids, z, { good: [z] }) }
    },
  },
  hidden: [
    { name: 'A single medicine', in: { root: [6], asked: [2, 6, 9] }, breaks: 'Expecting a node above, or a neighbour on both sides. There is only 6, and it stays the root.' },
    { name: 'Smaller and larger than all', in: { root: [30, 20, 50, null, 25, 40], asked: [60, 10] }, breaks: 'Doing nothing for a missing number. The way to 60 ends at 50, and the way to 10 at 20.', catches: ['Leaves the tree alone if the number is missing'] },
    { name: 'The farther neighbour', in: { root: [20, 10, 50], asked: [22] }, breaks: 'Pulling up the number that is closest. 20 is closer to 22, but the way down goes on from there and ends at 50.', catches: ['Pulls up the closest number if one is missing'] },
    { name: 'The neighbours have changed', in: { root: [20, 10, 50], asked: [50, 22] }, breaks: 'Searching in the tree of the beginning. 50 is the root by now, so the way to 22 ends at 20.', catches: ['Looks for missing numbers in the first tree'] },
    { name: 'Asked for twice', in: { root: [40, 20, 60, 10, 30], asked: [10, 30, 60, 10] }, breaks: 'Believing the first question for 10. It is the last one as well, so 10 ends at the top.', catches: ['Counts only the first question for a number'] },
    { name: 'A large branch in between', in: { root: [90, 20, null, 10, 50, null, null, 40, 70], asked: [20] }, breaks: 'Losing the branch between 20 and 90. All three of its nodes have to change over to the left of 90.' },
    { name: 'Most are never asked for', in: { root: [50, 20, 80, 10, 40, 60, 90, null, null, 30], asked: [60] }, breaks: 'Arranging the others anew. Who was never asked for stands to the others as at the beginning.', catches: ['Forgets how the others stood'] },
    { name: 'A short chain', in: { root: [15, 25, 35, 45, 55].flatMap((v, i) => (i ? [null, v] : [v])), asked: [55, 15] }, breaks: 'Turning in pairs, the upper two nodes first. That makes flatter trees, but it is another rule.', catches: ['Turns in pairs'] },
    { name: 'Three levels up', in: { root: [80, 40, null, 20, 60, null, null, 50], asked: [50, 45] }, breaks: 'Turning only once for each question. 50 has to go up three times until nobody is above it.', catches: ['Turns only once for each question'] },
    { name: 'Two thousand in a chain', size: 2000, make: (r, n) => ({ root: treeFrom(spread(n), (lo, hi) => hi), asked: range(0, n + (n >> 1)).map((i) => 1 + Math.floor(((i % n) * 999999) / Math.max(1, n - 1))) }), breaks: 'Turning in pairs, or only once. Each question goes to the very end of the chain.', catches: ['Turns in pairs', 'Turns only once for each question'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Mistakes with missing numbers, and with those that come several times. Both are among 200,000 questions.', near: ['turn-by-turn: python'] },
    { name: 'Largest size, a chain from below', size: 100000, make: 'worst', breaks: 'Doing every turn. What is asked for next has always gone down to the end of the chain.', catches: ['turn-by-turn', 'insert-by-last-question'] },
    { name: 'Largest size, a chain that bends', size: 100000, make: (r, n) => {
      const all = spread(n)
      return { root: treeFrom(all, (lo, hi) => ((n - hi + lo) % 2 ? lo : hi)), asked: r.list(2 * n, (i) => all[i % n]) }
    }, breaks: 'Expecting a chain to go to one side only. This one changes sides at each node, until the first round of questions has straightened it.', catches: ['turn-by-turn', 'insert-by-last-question'] },
    { name: 'Largest size, only a few are wanted', size: 100000, make: (r, n) => {
      const all = spread(n)
      return { root: treeFrom(all, (lo) => lo), asked: r.list(2 * n, () => all[r.int(Math.max(0, n - 20), n - 1)]) }
    }, breaks: 'Inserting all numbers one by one into an empty tree. Nearly 100,000 were never asked for and still hang in one chain.', catches: ['insert-by-last-question'] },
    { name: 'Largest size, only missing numbers', size: 100000, make: (r, n) => ({ root: treeFrom(range(1, n + 1).map((i) => 2 * i), (lo, hi) => hi), asked: r.list(2 * n, (i) => 2 * (i % n) + 1) }), breaks: 'Searching for a missing number along the whole chain. None of the 200,000 odd numbers is in the tree.', catches: ['turn-by-turn', 'insert-by-last-question'] },
  ],
  random(r, n) {
    if (n !== undefined && n >= 60) {
      const all = spread(n)
      return { root: treeFrom(all, r.int), asked: r.list(2 * n, () => (r.chance(0.9) ? r.pick(all) : r.int(1, 1000000))) }
    }
    const all = r.shuffle(range(1, 21)).slice(0, n === undefined ? r.int(1, 9) : Math.min(20, n)).sort((a, b) => a - b), chain = r.chance(0.3)
    return { root: treeFrom(all, (lo, hi) => (chain && r.chance(0.8) ? r.pick([lo, hi]) : r.int(lo, hi))), asked: r.list(r.int(1, 5), () => (r.chance(0.7) ? r.pick(all) : r.int(1, 21))) }
  },
  worst: (n) => ({ root: treeFrom(spread(n), (lo, hi) => hi), asked: range(0, 2 * n).map((i) => 1 + Math.floor(((i % n) * 999999) / Math.max(1, n - 1))) }),

  approaches: [
    {
      id: 'turn-by-turn',
      name: 'Do every turn',
      time: 'O(q · n)', space: 'O(n)', growth: false,
      cost: 'With n medicines and q questions: one question walks down to its node and turns it up again as many times. In a chain that is up to n steps each way, and a turn up leaves the chain as long as it was.',
      idea: [
        'Do just what the rule says. Note the nodes on the way down. Then go back along this way from below and turn the lowest node over each of them.',
        'A turn changes only two connections. The lower node gives the branch between both to the upper one and takes the upper one below itself.',
      ],
      right: 'Each question follows the rule word by word, so the tree after it is the one that is meant. No turn breaks the order, because the branch that changes over holds just the numbers between the two nodes.',
      use: 'When the tree is needed after each single question. And when the same few numbers are asked for again and again, because those stay near the top.',
      views: { tree: { type: 'tree', label: 'the medicines' } },
      *steps({ root: cells, asked }) {
        const kids = kidsOf(cells)
        let root = 0, turns = 0
        for (const number of asked) {
          const way = wayTo(cells, kids, root, number), low = way.at(-1), found = cells[low] === number
          yield { at: 'down', say: `${number} is asked for. ${found ? (way.length > 1 ? `The way down goes over ${listed(way.slice(0, -1).map((i) => cells[i]))}.` : 'It is the root already, so nothing turns.') : `It is missing, and the way down ends at ${cells[low]}.`}`, vars: { turns }, tree: draw(cells, kids, root, { now: way.slice(0, -1), [found ? 'good' : 'bad']: [low] }) }
          way.pop()
          while (way.length) {
            const high = way.pop(), s = cells[low] < cells[high] ? 0 : 1, between = kids[low][1 - s]
            kids[high][s] = between; kids[low][1 - s] = high; turns++
            if (way.length) { const over = way.at(-1); kids[over][kids[over].indexOf(high)] = low } else root = low
            yield { at: s ? 'right' : 'left', say: `${cells[low]} is turned over ${cells[high]}${way.length ? '' : ' and is the root now'}.${between === null ? '' : ` ${cells[between]} changes over to ${cells[high]}.`}`, vars: { turns }, tree: draw(cells, kids, root, { now: [low], pair: [high], ...(between === null ? {} : { kept: [between] }) }) }
          }
          root = low
        }
        yield { at: 'done', say: `All questions are done, with ${turns === 1 ? 'one turn' : `${turns} turns`} in all.`, vars: { turns }, tree: draw(cells, kids, root, { good: [root] }) }
        return levels(cells, kids, root)
      },
      code: {
        python: `
def pull_up(root, asked):
    for number in asked:
        way, node = [], root
        while node:
            way.append(node)                 #@ down
            if number == node.value:
                break
            node = node.left if number < node.value else node.right
        low = way.pop()
        while way:
            high = way.pop()
            if low.value < high.value:
                high.left, low.right = low.right, high   #@ left
            else:
                high.right, low.left = low.left, high    #@ right
        root = low
    return root                              #@ done
`,
        js: `
function pullUp(root, asked) {
  for (const number of asked) {
    const way = [];
    let node = root;
    while (node) {
      way.push(node);                        //@ down
      if (number === node.value) break;
      node = number < node.value ? node.left : node.right;
    }
    const low = way.pop();
    while (way.length) {
      const high = way.pop();
      if (low.value < high.value) {
        high.left = low.right;               //@ left
        low.right = high;                    //@ left
      } else {
        high.right = low.left;               //@ right
        low.left = high;                     //@ right
      }
    }
    root = low;
  }
  return root;                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode pullUp(TreeNode root, int[] asked) {
    ArrayDeque<TreeNode> way = new ArrayDeque<>();
    for (int number : asked) {
      TreeNode node = root;
      while (node != null) {
        way.push(node);                      //@ down
        if (number == node.value) break;
        node = number < node.value ? node.left : node.right;
      }
      TreeNode low = way.pop();
      while (!way.isEmpty()) {
        TreeNode high = way.pop();
        if (low.value < high.value) {
          high.left = low.right;             //@ left
          low.right = high;                  //@ left
        } else {
          high.right = low.left;             //@ right
          low.left = high;                   //@ right
        }
      }
      root = low;
    }
    return root;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* pullUp(TreeNode* root, const vector<int>& asked) {
  vector<TreeNode*> way;
  for (int number : asked) {
    TreeNode* node = root;
    while (node) {
      way.push_back(node);                   //@ down
      if (number == node->value) break;
      node = number < node->value ? node->left : node->right;
    }
    TreeNode* low = way.back();
    way.pop_back();
    while (!way.empty()) {
      TreeNode* high = way.back();
      way.pop_back();
      if (low->value < high->value) {
        high->left = low->right;             //@ left
        low->right = high;                   //@ left
      } else {
        high->right = low->left;             //@ right
        low->left = high;                    //@ right
      }
    }
    root = low;
  }
  return root;                               //@ done
}
`,
      },
    },
    {
      id: 'insert-by-last-question',
      name: 'Insert in the order of the last questions',
      time: 'O(n² + q log n)', space: 'O(n)', growth: false,
      cost: 'Each question is one search in a sorted list, 17 looks for 100,000 numbers. But then every number walks from the root down to its place. If the result is a chain, these are 5 billion steps.',
      idea: [
        'Who was pulled up last is the root. What was pulled up before that has gone down by one turn at most and stands right below, and so on. So only the last question for each number counts, and all turns before it have left no trace.',
        'Note for each number the question that asked for it last. Those that were never asked for get 0, −1, −2 and so on by their place at the beginning. Then insert all numbers into an empty search tree, the latest first.',
        'A missing number counts for one of its two neighbours in order: for the one whose note is older, because that one stands lower.',
      ],
      right: 'A new root stands above all others, and no turn puts one of the others above another one. So whoever stands above somebody was always asked for later, or stood above already at the beginning. In a tree that grows by inserting it is the same: whoever is above came earlier. And an order from above together with the order from left to right leaves only one tree.',
      use: 'To see what the tree looks like without drawing one single turn. For trees that do not get deep it is quick enough.',
      views: { notes: { type: 'grid', label: 'the last question for each number', look: 'table' }, tree: { type: 'tree', label: 'the tree, each number with its note' } },
      *steps({ root: cells, asked }) {
        const first = lastOf(cells, []), seen = []
        const { numbers, last } = lastOf(cells, asked, (s) => seen.push(s)), none = numbers.map(() => [null, null])
        const notes = (values, tone = {}) => ({ top: numbers.map(String), left: ['last'], rows: [values], tone: Object.fromEntries(Object.entries(tone).map(([t, is]) => [t, is.map((i) => [0, i])])) })
        yield { at: 'begin', say: 'Nobody has asked yet. The root gets 0, and the others get smaller and smaller numbers, level by level.', notes: notes(first.last), tree: draw(numbers, none, null) }
        for (const s of seen) yield { at: ['ask', ...(s.missing ? ['missing'] : []), ...(s.before ? ['before'] : []), 'note'], say: s.missing ? `Question ${s.q} is for ${s.number}, which is missing. ${s.around.length < 2 ? `Its only neighbour is ${numbers[s.i]}` : `Of its neighbours ${listed(s.around.map((k) => numbers[k]))} the older note is ${s.was[s.i]}, so ${numbers[s.i]} stands lower`} and gets ${s.q}.` : `Question ${s.q} is for ${s.number}. It gets ${s.q}${s.was[s.i] > 0 ? `, and question ${s.was[s.i]} is forgotten` : ''}.`, notes: notes(s.last, { good: [s.i], ...(s.missing ? { pair: s.around.filter((k) => k !== s.i) } : {}) }), tree: draw(numbers, none, null) }
        const order = range(0, numbers.length).sort((a, b) => last[b] - last[a]), kids = numbers.map(() => [null, null])
        for (const [k, i] of order.entries()) {
          if (!k) { yield { at: 'top', say: `${numbers[i]} has the largest note, ${last[i]}. It is the root.`, notes: notes(last, { good: [i] }), tree: draw(numbers, kids, i, { good: [i] }, last) }; continue }
          const way = wayTo(numbers, kids, order[0], numbers[i]), p = way.at(-1), side = numbers[i] < numbers[p] ? 0 : 1
          kids[p][side] = i
          yield { at: 'insert', say: `Next is ${numbers[i]} with ${last[i]}. From the root down it finds its place on the ${side ? 'right' : 'left'} of ${numbers[p]}.`, notes: notes(last, { good: order.slice(0, k), now: [i] }), tree: draw(numbers, kids, order[0], { now: [i], kept: way }, last) }
        }
        yield { at: 'done', say: 'All numbers are in. No node has a larger note than the one above it.', notes: notes(last, { good: order }), tree: draw(numbers, kids, order[0], {}, last) }
        return levels(numbers, kids, order[0])
      },
      code: {
        python: `
from bisect import bisect_left


def pull_up(root, asked):
    places = level_order(root)
    numbers = sorted(node.value for node in places)   #@ begin
    last = last_questions(places, numbers, asked)
    order = sorted(range(len(numbers)), key=lambda i: -last[i])
    top = TreeNode(numbers[order[0]])        #@ top
    for i in order[1:]:
        insert(top, numbers[i])              #@ insert
    return top                               #@ done


def insert(node, number):
    while True:
        if number < node.value:
            if not node.left:
                node.left = TreeNode(number)
                return
            node = node.left
        else:
            if not node.right:
                node.right = TreeNode(number)
                return
            node = node.right


def level_order(root):
    places = [root]
    for node in places:
        places += [child for child in (node.left, node.right) if child]
    return places


def last_questions(places, numbers, asked):
    last = [0] * len(numbers)
    for place, node in enumerate(places):
        last[bisect_left(numbers, node.value)] = -place   #@ begin
    for question, number in enumerate(asked, 1):
        i = bisect_left(numbers, number)     #@ ask
        if i == len(numbers) or numbers[i] != number:
            if i == len(numbers) or i > 0 and last[i - 1] < last[i]:   #@ missing
                i -= 1                       #@ before
        last[i] = question                   #@ note
    return last
`,
        js: `
function pullUp(root, asked) {
  const places = levelOrder(root);
  const numbers = places.map((node) => node.value).sort((a, b) => a - b);   //@ begin
  const last = lastQuestions(places, numbers, asked);
  const order = numbers.map((_, i) => i).sort((a, b) => last[b] - last[a]);
  const top = new TreeNode(numbers[order[0]]);   //@ top
  for (const i of order.slice(1)) {
    insert(top, numbers[i]);                 //@ insert
  }
  return top;                                //@ done
}

function insert(node, number) {
  for (;;) {
    const side = number < node.value ? 'left' : 'right';
    if (!node[side]) {
      node[side] = new TreeNode(number);
      return;
    }
    node = node[side];
  }
}

function levelOrder(root) {
  const places = [root];
  for (const node of places) {
    if (node.left) places.push(node.left);
    if (node.right) places.push(node.right);
  }
  return places;
}

function lastQuestions(places, numbers, asked) {
  const last = new Int32Array(numbers.length);
  places.forEach((node, place) => {
    last[find(numbers, node.value)] = -place;   //@ begin
  });
  asked.forEach((number, k) => {
    let i = find(numbers, number);           //@ ask
    if (numbers[i] !== number) {
      if (i === numbers.length || (i > 0 && last[i - 1] < last[i])) {   //@ missing
        i--;                                 //@ before
      }
    }
    last[i] = k + 1;                         //@ note
  });
  return last;
}

function find(numbers, number) {
  let low = 0, high = numbers.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (numbers[middle] < number) low = middle + 1;
    else high = middle;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode pullUp(TreeNode root, int[] asked) {
    List<TreeNode> places = levelOrder(root);
    int[] numbers = places.stream().mapToInt(node -> node.value).sorted().toArray();   //@ begin
    int[] last = lastQuestions(places, numbers, asked);
    Integer[] order = new Integer[numbers.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> Integer.compare(last[b], last[a]));
    TreeNode top = new TreeNode(numbers[order[0]]);   //@ top
    for (int k = 1; k < order.length; k++) {
      insert(top, numbers[order[k]]);        //@ insert
    }
    return top;                              //@ done
  }

  static void insert(TreeNode node, int number) {
    while (true) {
      if (number < node.value) {
        if (node.left == null) {
          node.left = new TreeNode(number);
          return;
        }
        node = node.left;
      } else {
        if (node.right == null) {
          node.right = new TreeNode(number);
          return;
        }
        node = node.right;
      }
    }
  }

  static List<TreeNode> levelOrder(TreeNode root) {
    List<TreeNode> places = new ArrayList<>(List.of(root));
    for (int k = 0; k < places.size(); k++) {
      TreeNode node = places.get(k);
      if (node.left != null) places.add(node.left);
      if (node.right != null) places.add(node.right);
    }
    return places;
  }

  static int[] lastQuestions(List<TreeNode> places, int[] numbers, int[] asked) {
    int count = numbers.length;
    int[] last = new int[count];
    for (int place = 0; place < count; place++) {
      last[Arrays.binarySearch(numbers, places.get(place).value)] = -place;   //@ begin
    }
    for (int k = 0; k < asked.length; k++) {
      int i = Arrays.binarySearch(numbers, asked[k]);   //@ ask
      if (i < 0) {
        i = -i - 1;
        if (i == count || (i > 0 && last[i - 1] < last[i])) {   //@ missing
          i--;                               //@ before
        }
      }
      last[i] = k + 1;                       //@ note
    }
    return last;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

void insert(TreeNode* node, int number) {
  while (true) {
    TreeNode*& side = number < node->value ? node->left : node->right;
    if (!side) {
      side = new TreeNode(number);
      return;
    }
    node = side;
  }
}

vector<TreeNode*> levelOrder(TreeNode* root) {
  vector<TreeNode*> places = {root};
  for (size_t k = 0; k < places.size(); k++) {
    TreeNode* node = places[k];
    if (node->left) places.push_back(node->left);
    if (node->right) places.push_back(node->right);
  }
  return places;
}

int find(const vector<int>& numbers, int number) {
  return lower_bound(numbers.begin(), numbers.end(), number) - numbers.begin();
}

vector<int> lastQuestions(const vector<TreeNode*>& places, const vector<int>& numbers,
                          const vector<int>& asked) {
  int count = numbers.size();
  vector<int> last(count);
  for (int place = 0; place < count; place++) {
    last[find(numbers, places[place]->value)] = -place;   //@ begin
  }
  for (int k = 0; k < (int) asked.size(); k++) {
    int i = find(numbers, asked[k]);         //@ ask
    if (i == count || numbers[i] != asked[k]) {
      if (i == count || (i > 0 && last[i - 1] < last[i])) {   //@ missing
        i--;                                 //@ before
      }
    }
    last[i] = k + 1;                         //@ note
  }
  return last;
}

TreeNode* pullUp(TreeNode* root, const vector<int>& asked) {
  vector<TreeNode*> places = levelOrder(root);
  vector<int> numbers;
  for (TreeNode* node : places) numbers.push_back(node->value);   //@ begin
  sort(numbers.begin(), numbers.end());      //@ begin
  vector<int> last = lastQuestions(places, numbers, asked);
  vector<int> order(numbers.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) { return last[a] > last[b]; });
  TreeNode* top = new TreeNode(numbers[order[0]]);   //@ top
  for (size_t k = 1; k < order.size(); k++) {
    insert(top, numbers[order[k]]);          //@ insert
  }
  return top;                                //@ done
}
`,
      },
    },
    {
      id: 'read-off-the-tree',
      name: 'Read the tree off the last questions',
      time: 'O((n + q) log n)', space: 'O(n)', growth: false,
      cost: 'Sorting n numbers and one search in the sorted list for each of q questions, 17 looks each. After that every number enters the right edge of the tree once and leaves it at most once. How deep the tree is does not matter.',
      idea: [
        'Only the last question for each number counts. Note it, and give 0, −1, −2 to those that nobody has asked for, level by level. The tree at the end is the one in which nobody has a larger note than the node above.',
        'Such a tree can be built from left to right, without going down from the root. Each new number is larger than all before it, so it belongs on the right edge of the tree. From the lower end of this edge take away all nodes with a smaller note. They become the left branch of the new one, and the new one hangs on the right of the node that stopped this.',
        'For a missing number the older note of its two neighbours tells where the way down would have ended.',
      ],
      right: 'When a node is pulled up, it stands above all others, and among the others nobody gets a new node above. So everybody was asked for later than all nodes below, or stood above them from the beginning. With different notes there is only one such tree: the largest note is the root and parts the numbers into left and right, and the same holds on both sides. Two neighbours in order always stand one below the other. The way to a missing number between them passes the upper one and ends at the lower one, and that has the older note.',
      use: 'When only the state after many questions is wanted. The stack for the right edge builds any tree that is given by two orders like this.',
      views: { notes: { type: 'grid', label: 'the last question for each number', look: 'table' }, tree: { type: 'tree', label: 'the tree so far, its right edge in brown' } },
      *steps({ root: cells, asked }) {
        const first = lastOf(cells, []), seen = []
        const { numbers, last } = lastOf(cells, asked, (s) => seen.push(s)), none = numbers.map(() => [null, null])
        const notes = (values, tone = {}) => ({ top: numbers.map(String), left: ['last'], rows: [values], tone: Object.fromEntries(Object.entries(tone).map(([t, is]) => [t, is.map((i) => [0, i])])) })
        yield { at: 'begin', say: 'Sort the numbers and give each a note: the root 0, the others -1, -2 and so on, level by level.', notes: notes(first.last), tree: draw(numbers, none, null) }
        for (const s of seen) yield { at: ['ask', ...(s.missing ? ['missing'] : []), ...(s.before ? ['before'] : []), 'note'], say: s.missing ? `${s.number} is missing. ${s.around.length < 2 ? `At this end there is only ${numbers[s.i]}` : `Beside it are ${s.around.map((k) => `${numbers[k]} with ${s.was[k]}`).join(' and ')}. The older one is where the way ends, so ${numbers[s.i]}`} gets the note ${s.q}.` : `Question ${s.q} asks for ${s.number}, so its note is ${s.q} now. Nothing is turned.`, notes: notes(s.last, { good: [s.i], ...(s.missing ? { pair: s.around.filter((k) => k !== s.i) } : {}) }), tree: draw(numbers, none, null) }
        const kids = numbers.map(() => [null, null]), edge = []
        for (const i of range(0, numbers.length)) {
          const off = []
          while (edge.length && last[edge.at(-1)] < last[i]) { off.push(edge.pop()); kids[i][0] = off.at(-1) }
          const over = edge.at(-1) ?? null
          if (over !== null) kids[over][1] = i
          edge.push(i)
          const who = `${numbers[i]} has ${last[i]}`, gone = listed(off.map((k) => numbers[k]))
          yield { at: [...(off.length ? ['take'] : []), ...(over === null ? [] : ['hang']), 'edge'], say: !off.length ? (over === null ? `${who}. It is the first one.` : `${who}, less than the ${last[over]} of ${numbers[over]}. So it hangs on the right of ${numbers[over]}.`) : `${who}. ${gone} on the edge ${off.length === 1 ? 'has' : 'have'} less and ${off.length === 1 ? 'becomes' : 'become'} its left branch. ${over === null ? `${numbers[i]} is at the top now.` : `It hangs on the right of ${numbers[over]}.`}`, notes: notes(last, { kept: range(0, i), now: [i] }), tree: draw(numbers, kids, edge[0], { now: edge, pair: off }, last) }
        }
        yield { at: 'done', say: 'Every number is in its place. Each note is smaller than the one above it, and from left to right the numbers rise.', notes: notes(last), tree: draw(numbers, kids, edge[0], { good: [edge[0]] }, last) }
        return levels(numbers, kids, edge[0])
      },
      code: {
        python: `
from bisect import bisect_left


def pull_up(root, asked):
    places = level_order(root)
    numbers = sorted(node.value for node in places)   #@ begin
    last = last_questions(places, numbers, asked)
    nodes = [TreeNode(number) for number in numbers]
    edge = []
    for i in range(len(nodes)):
        while edge and last[edge[-1]] < last[i]:
            nodes[i].left = nodes[edge.pop()]   #@ take
        if edge:
            nodes[edge[-1]].right = nodes[i]   #@ hang
        edge.append(i)                       #@ edge
    return nodes[edge[0]]                    #@ done


def level_order(root):
    places = [root]
    for node in places:
        places += [child for child in (node.left, node.right) if child]
    return places


def last_questions(places, numbers, asked):
    last = [0] * len(numbers)
    for place, node in enumerate(places):
        last[bisect_left(numbers, node.value)] = -place   #@ begin
    for question, number in enumerate(asked, 1):
        i = bisect_left(numbers, number)     #@ ask
        if i == len(numbers) or numbers[i] != number:
            if i == len(numbers) or i > 0 and last[i - 1] < last[i]:   #@ missing
                i -= 1                       #@ before
        last[i] = question                   #@ note
    return last
`,
        js: `
function pullUp(root, asked) {
  const places = levelOrder(root);
  const numbers = places.map((node) => node.value).sort((a, b) => a - b);   //@ begin
  const last = lastQuestions(places, numbers, asked);
  const nodes = numbers.map((number) => new TreeNode(number));
  const edge = [];
  for (let i = 0; i < nodes.length; i++) {
    while (edge.length && last[edge.at(-1)] < last[i]) {
      nodes[i].left = nodes[edge.pop()];     //@ take
    }
    if (edge.length) nodes[edge.at(-1)].right = nodes[i];   //@ hang
    edge.push(i);                            //@ edge
  }
  return nodes[edge[0]];                     //@ done
}

function levelOrder(root) {
  const places = [root];
  for (const node of places) {
    if (node.left) places.push(node.left);
    if (node.right) places.push(node.right);
  }
  return places;
}

function lastQuestions(places, numbers, asked) {
  const last = new Int32Array(numbers.length);
  places.forEach((node, place) => {
    last[find(numbers, node.value)] = -place;   //@ begin
  });
  asked.forEach((number, k) => {
    let i = find(numbers, number);           //@ ask
    if (numbers[i] !== number) {
      if (i === numbers.length || (i > 0 && last[i - 1] < last[i])) {   //@ missing
        i--;                                 //@ before
      }
    }
    last[i] = k + 1;                         //@ note
  });
  return last;
}

function find(numbers, number) {
  let low = 0, high = numbers.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (numbers[middle] < number) low = middle + 1;
    else high = middle;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode pullUp(TreeNode root, int[] asked) {
    List<TreeNode> places = levelOrder(root);
    int[] numbers = places.stream().mapToInt(node -> node.value).sorted().toArray();   //@ begin
    int[] last = lastQuestions(places, numbers, asked);
    TreeNode[] nodes = new TreeNode[numbers.length];
    ArrayDeque<Integer> edge = new ArrayDeque<>();
    for (int i = 0; i < nodes.length; i++) {
      nodes[i] = new TreeNode(numbers[i]);
      while (!edge.isEmpty() && last[edge.peek()] < last[i]) {
        nodes[i].left = nodes[edge.pop()];   //@ take
      }
      if (!edge.isEmpty()) nodes[edge.peek()].right = nodes[i];   //@ hang
      edge.push(i);                          //@ edge
    }
    return nodes[edge.peekLast()];           //@ done
  }

  static List<TreeNode> levelOrder(TreeNode root) {
    List<TreeNode> places = new ArrayList<>(List.of(root));
    for (int k = 0; k < places.size(); k++) {
      TreeNode node = places.get(k);
      if (node.left != null) places.add(node.left);
      if (node.right != null) places.add(node.right);
    }
    return places;
  }

  static int[] lastQuestions(List<TreeNode> places, int[] numbers, int[] asked) {
    int count = numbers.length;
    int[] last = new int[count];
    for (int place = 0; place < count; place++) {
      last[Arrays.binarySearch(numbers, places.get(place).value)] = -place;   //@ begin
    }
    for (int k = 0; k < asked.length; k++) {
      int i = Arrays.binarySearch(numbers, asked[k]);   //@ ask
      if (i < 0) {
        i = -i - 1;
        if (i == count || (i > 0 && last[i - 1] < last[i])) {   //@ missing
          i--;                               //@ before
        }
      }
      last[i] = k + 1;                       //@ note
    }
    return last;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<TreeNode*> levelOrder(TreeNode* root) {
  vector<TreeNode*> places = {root};
  for (size_t k = 0; k < places.size(); k++) {
    TreeNode* node = places[k];
    if (node->left) places.push_back(node->left);
    if (node->right) places.push_back(node->right);
  }
  return places;
}

int find(const vector<int>& numbers, int number) {
  return lower_bound(numbers.begin(), numbers.end(), number) - numbers.begin();
}

vector<int> lastQuestions(const vector<TreeNode*>& places, const vector<int>& numbers,
                          const vector<int>& asked) {
  int count = numbers.size();
  vector<int> last(count);
  for (int place = 0; place < count; place++) {
    last[find(numbers, places[place]->value)] = -place;   //@ begin
  }
  for (int k = 0; k < (int) asked.size(); k++) {
    int i = find(numbers, asked[k]);         //@ ask
    if (i == count || numbers[i] != asked[k]) {
      if (i == count || (i > 0 && last[i - 1] < last[i])) {   //@ missing
        i--;                                 //@ before
      }
    }
    last[i] = k + 1;                         //@ note
  }
  return last;
}

TreeNode* pullUp(TreeNode* root, const vector<int>& asked) {
  vector<TreeNode*> places = levelOrder(root);
  vector<int> numbers;
  for (TreeNode* node : places) numbers.push_back(node->value);   //@ begin
  sort(numbers.begin(), numbers.end());      //@ begin
  vector<int> last = lastQuestions(places, numbers, asked);
  vector<TreeNode*> nodes;
  for (int number : numbers) nodes.push_back(new TreeNode(number));
  vector<int> edge;
  for (int i = 0; i < (int) nodes.size(); i++) {
    while (!edge.empty() && last[edge.back()] < last[i]) {
      nodes[i]->left = nodes[edge.back()];   //@ take
      edge.pop_back();
    }
    if (!edge.empty()) nodes[edge.back()]->right = nodes[i];   //@ hang
    edge.push_back(i);                       //@ edge
  }
  return nodes[edge[0]];                     //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the tree alone if the number is missing',
      js: `
function pullUp(root, asked) {
  for (const number of asked) {
    const way = [];
    let node = root;
    while (node && node.value !== number) { way.push(node); node = number < node.value ? node.left : node.right; }
    if (!node) continue;
    while (way.length) {
      const high = way.pop();
      if (node.value < high.value) { high.left = node.right; node.right = high; } else { high.right = node.left; node.left = high; }
    }
    root = node;
  }
  return root;
}
`,
    },
    {
      name: 'Counts only the first question for a number',
      js: `
function pullUp(root, asked) {
  const places = [root];
  for (const node of places) { if (node.left) places.push(node.left); if (node.right) places.push(node.right); }
  const numbers = places.map((node) => node.value).sort((a, b) => a - b), place = new Map(numbers.map((v, i) => [v, i])), last = [];
  places.forEach((node, k) => { last[place.get(node.value)] = -k; });
  asked.forEach((number, k) => {
    let low = 0, high = numbers.length;
    while (low < high) { const middle = (low + high) >> 1; if (numbers[middle] < number) low = middle + 1; else high = middle; }
    if (numbers[low] !== number && (low === numbers.length || (low > 0 && last[low - 1] < last[low]))) low--;
    if (last[low] <= 0) last[low] = asked.length - k;
  });
  const nodes = numbers.map((v) => new TreeNode(v)), edge = [];
  nodes.forEach((node, i) => {
    while (edge.length && last[edge.at(-1)] < last[i]) node.left = nodes[edge.pop()];
    if (edge.length) nodes[edge.at(-1)].right = node;
    edge.push(i);
  });
  return nodes[edge[0]];
}
`,
    },
    {
      name: 'Turns in pairs',
      js: `
function pullUp(root, asked) {
  const turn = (low, high) => {
    if (low.value < high.value) { high.left = low.right; low.right = high; } else { high.right = low.left; low.left = high; }
  };
  for (const number of asked) {
    const way = [];
    let node = root;
    while (node) { way.push(node); if (node.value === number) break; node = number < node.value ? node.left : node.right; }
    const low = way.pop();
    while (way.length) {
      const high = way.pop(), top = way.pop();
      if (!top) { turn(low, high); break; }
      if ((low.value < high.value) === (high.value < top.value)) { turn(high, top); turn(low, high); } else { turn(low, high); turn(low, top); }
    }
    root = low;
  }
  return root;
}
`,
    },
    {
      name: 'Pulls up the closest number if one is missing',
      js: `
function pullUp(root, asked) {
  for (const number of asked) {
    let goal = root.value;
    for (let node = root; node; node = number < node.value ? node.left : node.right) {
      if (Math.abs(node.value - number) < Math.abs(goal - number)) goal = node.value;
      if (node.value === number) break;
    }
    const way = [];
    let node = root;
    while (node.value !== goal) { way.push(node); node = goal < node.value ? node.left : node.right; }
    while (way.length) {
      const high = way.pop();
      if (node.value < high.value) { high.left = node.right; node.right = high; } else { high.right = node.left; node.left = high; }
    }
    root = node;
  }
  return root;
}
`,
    },
    {
      name: 'Turns only once for each question',
      js: `
function pullUp(root, asked) {
  for (const number of asked) {
    const way = [];
    let node = root;
    while (node) { way.push(node); if (node.value === number) break; node = number < node.value ? node.left : node.right; }
    const low = way.pop(), high = way.pop(), top = way.pop();
    if (!high) continue;
    if (low.value < high.value) { high.left = low.right; low.right = high; } else { high.right = low.left; low.left = high; }
    if (!top) root = low; else if (low.value < top.value) top.left = low; else top.right = low;
  }
  return root;
}
`,
    },
    {
      name: 'Forgets how the others stood',
      js: `
function pullUp(root, asked) {
  const places = [root];
  for (const node of places) { if (node.left) places.push(node.left); if (node.right) places.push(node.right); }
  const numbers = places.map((node) => node.value).sort((a, b) => a - b), last = numbers.map(() => 0);
  asked.forEach((number, k) => {
    let low = 0, high = numbers.length;
    while (low < high) { const middle = (low + high) >> 1; if (numbers[middle] < number) low = middle + 1; else high = middle; }
    if (numbers[low] !== number && (low === numbers.length || (low > 0 && last[low - 1] < last[low]))) low--;
    last[low] = k + 1;
  });
  const nodes = numbers.map((v) => new TreeNode(v)), edge = [];
  nodes.forEach((node, i) => {
    while (edge.length && last[edge.at(-1)] < last[i]) node.left = nodes[edge.pop()];
    if (edge.length) nodes[edge.at(-1)].right = node;
    edge.push(i);
  });
  return nodes[edge[0]];
}
`,
    },
    {
      name: 'Looks for missing numbers in the first tree',
      js: `
function pullUp(root, asked) {
  const places = [root];
  for (const node of places) { if (node.left) places.push(node.left); if (node.right) places.push(node.right); }
  const numbers = places.map((node) => node.value).sort((a, b) => a - b), place = new Map(numbers.map((v, i) => [v, i])), last = [], first = [];
  places.forEach((node, k) => { last[place.get(node.value)] = -k; first[place.get(node.value)] = -k; });
  asked.forEach((number, k) => {
    let low = 0, high = numbers.length;
    while (low < high) { const middle = (low + high) >> 1; if (numbers[middle] < number) low = middle + 1; else high = middle; }
    if (numbers[low] !== number && (low === numbers.length || (low > 0 && first[low - 1] < first[low]))) low--;
    last[low] = k + 1;
  });
  const nodes = numbers.map((v) => new TreeNode(v)), edge = [];
  nodes.forEach((node, i) => {
    while (edge.length && last[edge.at(-1)] < last[i]) node.left = nodes[edge.pop()];
    if (edge.length) nodes[edge.at(-1)].right = node;
    edge.push(i);
  });
  return nodes[edge[0]];
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving a missing number without effect', text: 'The way down was walked all the same, and the rule pulls up its last node. Who skips these questions gets a wrong root as soon as the last number is missing.', wrong: 'Leaves the tree alone if the number is missing', shows: { root: [17, 11, 26], asked: [13] } },
    { title: 'Taking the closest number', text: 'The last node on the way down is the neighbour that stands lower, not the one that is closer. Which of the two it is can change with every question.', wrong: 'Pulls up the closest number if one is missing', shows: { root: [17, 11, 26], asked: [18] } },
    { title: 'Turning in pairs', text: 'There is a well-known tree that turns the upper two nodes first when both lines go the same way. Long chains get half as long in passing. But that gives another tree than the one that is asked for here.', wrong: 'Turns in pairs', shows: { root: [33, 22, null, 11], asked: [11] } },
    { title: 'Giving all the others the same note', text: 'Numbers that were never asked for are not equal to each other. Two of them keep standing one above the other as they did at the beginning, so their notes need an order too.', wrong: 'Forgets how the others stood', shows: { root: [12, 7, 25, 3], asked: [25] } },
  ],
  questions: [
    { q: 'Is such a tree good for searching?', a: 'It depends on the questions. If a few numbers are wanted again and again, they stay near the top. If all numbers come one after the other, it becomes a chain, and each way is as long as the tree is large.' },
    { q: 'What would turning in pairs change?', a: 'That tree is called a splay tree. If the node and the one above it hang on the same side, the upper one is turned first. Each long way is then folded to about half its length, so many questions together take O(log n) each. But its shape does not follow from the last questions alone.' },
    { q: 'Why may the notes of the others be 0, −1, −2?', a: 'Any numbers do that are smaller than every question and that fall from a node to its children. Level by level the parents come first, so counting downwards fulfils this.' },
    { q: 'What if the tree is needed after every question?', a: 'Then the turns have to be made, or the way is cut in one walk from above: smaller nodes go to the left part, larger ones to the right part. Writing the whole tree down each time would be the larger work anyway.' },
  ],
  related: ['turn-a-tree-at-a-node', 'orders-that-build-the-same-search-tree', 'delete-from-a-balanced-tree', 'move-to-the-front-of-a-pile'],
}
