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
const real = (cells) => cells.map((_, i) => i).filter((i) => cells[i] !== null)
// The frequencies as points on a line. The band over two of them carries their distance.
const dial = (cells, tone, gap) => {
  const all = real(cells).map((i) => cells[i]), on = {}
  for (const [name, list] of Object.entries(tone)) on[name] = list.map((i) => cells[i])
  return { from: Math.min(...all), to: Math.max(...all), points: all, tone: on, span: gap ? { [Math.abs(cells[gap[0]] - cells[gap[1]])]: [Math.min(cells[gap[0]], cells[gap[1]]), Math.max(cells[gap[0]], cells[gap[1]]), gap[2]] } : {} }
}

export default {
  rank: 482,
  title: 'Smallest difference in a search tree',
  also: ['minimum absolute difference in BST', 'minimum distance between BST nodes', 'two closest values of a tree'],
  level: 'easy',
  sections: ['binary-trees'],
  tags: ['tree', 'depth-first search', 'stack'],
  topics: ['bst', 'trees'],
  about: 'Radio stations hang in a search tree by their frequency. How close together are the two that are closest to each other?',

  task: [
    'The radio stations of a country are kept in a search tree by their frequency in kilohertz: at every node the lower frequencies hang on the left, the higher ones on the right. Two stations that are too close together disturb each other.',
    'You get the `root` of this tree. Return the difference between the two frequencies that are closest to each other. There are at least two stations, and no two have the same frequency. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'smallestGap',
    takes: { root: { type: 'tree', label: 'Search tree, level by level', min: 0, max: 1000000000, least: 2, upTo: 100000, most: 11 } },
    gives: 'int',
    valid({ root }) {
      const odd = misplaced(root)
      return odd === undefined ? undefined : `Search tree: ${odd} is in the wrong place. Smaller values belong on the left, larger ones on the right.`
    },
  },
  examples: [
    { in: { root: [50, 20, 80, 8, 42, 62, 95, null, null, null, null, 55] }, out: 5, why: 'The stations at 50 and 55 are 5 apart. In the tree they are three lines away from each other.' },
    { in: { root: [9, 3, 20] }, out: 6, why: 'From 3 to 9 it is 6, from 9 to 20 it is 11. There is no station at 0, so the 3 has no neighbour below it.' },
    { in: { root: [700, 300, null, null, 610, 480] }, out: 90, why: 'In rising order you read 300, 480, 610, 700. The last two are closest, and yet 610 hangs two lines below 700.' },
  ],
  limits: [
    { is: '2 to 100,000 nodes', so: 'There are about 5 billion pairs of stations. Comparing them all takes far too long.' },
    { is: 'At most 500 levels', so: 'One way from the root down holds at most 500 nodes, so a pile for the nodes that wait stays small.', met: ({ root }) => height(root) === 500 },
    { is: 'Different frequencies between 0 and 1,000,000,000' },
  ],
  hints: [
    'Put a finger on one station on the scale of a radio. Which stations can be the closest to it? Two are enough to ask.',
    'So only neighbours in rising order matter. In a search tree you need not sort for this order: in which order do you have to visit the nodes?',
    'Visit the left part, then the node, then the right part. What must you remember from the node before, so that you can compare?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'stations in the tree' }, dial: { type: 'line', label: 'the same stations on the scale of a radio' } },
    *steps({ root }) {
      const at = (x) => root.indexOf(x), draw = (say, tone = {}, gap) => ({ say, tree: { cells: root, tone }, dial: dial(root, tone, gap) })
      yield draw('Eight radio stations hang in a search tree. Below you see where they lie on the scale.')
      yield draw('Which two are closest to each other? What counts is the distance on the scale, for example 12 from 8 to 20.', { now: [at(8), at(20)] }, [at(8), at(20), 'now'])
      yield draw('In the tree 55 hangs directly below 62, and they are 7 apart. But there is a closer pair.', { bad: [at(62), at(55)] }, [at(55), at(62), 'bad'])
      yield draw('50 and 55 are only 5 apart, although they are three lines away from each other in the tree. The answer is 5.', { good: [at(50), at(55)] }, [at(50), at(55), 'good'])
    },
  },
  cases: [
    { name: 'Two nodes, right child', in: { root: [7, null, 31] } },
    { name: 'Smallest and largest frequency', in: { root: [1000000000, 0] } },
    { name: 'Closest at the lower end', in: { root: [50, 20, 90, 18, 34, 70, 120] } },
    { name: 'Closest at the upper end', in: { root: [50, 20, 90, 5, 34, 70, 93] } },
    { name: 'The root and the last one before it', in: { root: [50, 10, 90, null, 30, 70, null, null, 48] } },
    { name: 'The root and the first one after it', in: { root: [50, 10, 90, null, 30, 70, null, null, null, 53] } },
    { name: 'A branch to the right', in: { root: [10, null, 40, null, 65, null, 77, null, 98] } },
    { name: 'A branch to the left', in: { root: [98, 90, null, 70, null, 40, null, 1] } },
    { name: 'All equally far apart', in: { root: [40, 20, 60, 10, 30, 50, 70] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(2, 11)) {
    const [least, most] = n > 100 ? [1000, 9000] : [1, 40]
    let x = r.int(0, 60)
    return { root: treeFrom(r.list(n, () => { x += r.int(least, most); return x }), r.int) }
  },
  // The largest values form a branch of up to 483 nodes, the rest hangs below it in 17 levels. The closest pair is the last one.
  worst(n) {
    const long = Math.min(483, n >> 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 9 * i - (i === n - 1 ? 4 : 0)), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)) }
  },

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair of stations',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The first station has n - 1 others to look at, the next one n - 2, and so on down to 1. Added up that is about n² / 2 comparisons. The list holds all n frequencies.',
      idea: [
        'Collect all frequencies in a list. The order does not matter.',
        'Take each frequency and compare it with every one behind it in the list. Keep the smallest difference seen so far.',
      ],
      right: 'Every pair has one of the two first in the list. When its turn comes, it is compared with the other one. So no pair is left out, and the smallest of all differences is found.',
      use: 'For a handful of values without any order. Here it throws away what the tree already knows.',
      views: { tree: { type: 'tree', label: 'tree' }, dial: { type: 'line', label: 'scale, with the nearest one of those left' } },
      *steps({ root }) {
        const places = real(root), kids = kidsOf(root)
        let best = Infinity
        yield { at: 'collect', say: `Collect the ${places.length} frequencies in a list. Then compare each one with all behind it.`, tree: { cells: root, kids, tone: {} }, dial: dial(root, {}) }
        for (const [n, i] of places.entries()) {
          const rest = places.slice(n + 1), x = root[i]
          if (!rest.length) break
          const near = rest.reduce((a, b) => (Math.abs(root[b] - x) < Math.abs(root[a] - x) ? b : a)), gap = Math.abs(root[near] - x), better = gap < best
          if (better) best = gap
          const tone = { gone: places.slice(0, n), now: [i], pair: [near] }
          yield { at: better ? ['pair', 'better'] : 'pair', say: `Compare ${x} with ${rest.length === 1 ? 'the last one' : `the ${rest.length} that are left`}. The nearest is ${root[near]}, ${gap} away. ${better ? `Best so far: ${best}.` : `${best} stays the best.`}`, vars: { best }, tree: { cells: root, kids, tone }, dial: dial(root, tone, [i, near, 'now']) }
        }
        yield { at: 'done', say: `All pairs were compared. The smallest difference is ${best}.`, vars: { best }, tree: { cells: root, kids, tone: { kept: places } }, dial: dial(root, { kept: places }) }
        return best
      },
      code: {
        python: `
def smallest_gap(root):
    values = []
    waiting = [root]
    while waiting:
        node = waiting.pop()
        if node:
            values.append(node.value)            #@ collect
            waiting.append(node.left)
            waiting.append(node.right)
    best = abs(values[0] - values[1])
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            gap = abs(values[i] - values[j])     #@ pair
            if gap < best:
                best = gap                       #@ better
    return best                                  #@ done
`,
        js: `
function smallestGap(root) {
  const values = [], waiting = [root];
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (!node) continue;
    values.push(node.value);                     //@ collect
    waiting.push(node.left, node.right);
  }
  let best = Infinity;
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      const gap = values[i] < values[j] ? values[j] - values[i] : values[i] - values[j];   //@ pair
      if (gap < best) best = gap;                //@ better
    }
  }
  return best;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestGap(TreeNode root) {
    List<Integer> values = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.push(root);
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      values.add(node.value);                    //@ collect
      if (node.left != null) waiting.push(node.left);
      if (node.right != null) waiting.push(node.right);
    }
    int best = Integer.MAX_VALUE;
    for (int i = 0; i < values.size(); i++) {
      for (int j = i + 1; j < values.size(); j++) {
        int gap = Math.abs(values.get(i) - values.get(j));   //@ pair
        if (gap < best) best = gap;              //@ better
      }
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int smallestGap(TreeNode* root) {
  vector<int> values;
  vector<TreeNode*> waiting = {root};
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    if (!node) continue;
    values.push_back(node->value);               //@ collect
    waiting.push_back(node->left);
    waiting.push_back(node->right);
  }
  int best = INT_MAX;
  for (size_t i = 0; i < values.size(); i++) {
    for (size_t j = i + 1; j < values.size(); j++) {
      int gap = abs(values[i] - values[j]);      //@ pair
      if (gap < best) best = gap;                //@ better
    }
  }
  return best;                                   //@ done
}
`,
      },
    },
    {
      id: 'ends-of-each-part',
      name: 'Hand up the lowest and highest of each part',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every node makes two comparisons and hands two numbers up, so n nodes take about n steps. The open calls are one way from the root down, at most h.',
      idea: [
        'Stand at a node. Which value below it is closest to its own? On the left all are smaller, so it is the highest one there. On the right it is the lowest one.',
        'So a node only needs two numbers from its children: the highest value of the left part and the lowest value of the right part. It compares itself with both.',
        'Then it hands up the two ends of its own part: the lowest value from the left, the highest from the right. Where a side is empty, the node itself is this end.',
      ],
      right: 'Take the closest pair. Nothing lies between the two on the scale. If each hung in another branch, the node where the branches part would lie between them. So one of the two hangs below the other: it is the highest on its left or the lowest on its right, and these are the two that every node looks at.',
      use: 'When each part has to report something about itself anyway, for example its size or whether it is in order.',
      views: { tree: { type: 'tree', label: 'tree, with the lowest and highest of each part' }, dial: { type: 'line', label: 'scale' } },
      *steps({ root }) {
        const kids = kidsOf(root), ends = {}, done = [], order = []
        const walk = (i) => { if (i === null) return; kids[i].forEach(walk); order.push(i) }
        walk(0)
        let best = Infinity
        const place = (x) => root.indexOf(x), notes = () => Object.fromEntries(Object.entries(ends).filter(([, e]) => e).map(([i, [lo, hi]]) => [i, lo === hi ? `${lo}` : `${lo}–${hi}`]))
        yield { at: 'open', say: 'Start at the bottom. Every part tells the node above it where it begins and where it ends.', tree: { cells: root, kids, notes: {}, tone: {} }, dial: dial(root, {}) }
        for (const i of order) {
          const [l, r] = kids[i], x = root[i], from = best, said = []
          let near = null
          const look = (y, side) => { const gap = Math.abs(x - y); said.push(`${side} is ${y}, ${gap} away`); if (near === null || gap < Math.abs(x - near)) near = y; if (gap < best) best = gap }
          if (l !== null) look(ends[l][1], 'The highest on its left')
          if (r !== null) look(ends[r][0], said.length ? 'the lowest on its right' : 'The lowest on its right')
          ends[i] = [l === null ? x : ends[l][0], r === null ? x : ends[r][1]]
          const tone = { kept: [...done], now: [i], pair: [...(l === null ? [] : [place(ends[l][1])]), ...(r === null ? [] : [place(ends[r][0])])] }
          if (l !== null) ends[l] = null
          if (r !== null) ends[r] = null
          done.push(i)
          const marks = [...(l === null ? [] : ['left']), ...(r === null ? [] : ['right']), 'up']
          yield { at: said.length ? marks.slice(0, 3) : 'up', say: said.length ? `At ${x}: ${said.join(', ').replace(/^T/, 't')}. ${best < from ? `Best so far: ${best}.` : `${best} stays the best.`}` : `${x} is a leaf. Its part begins and ends with ${x}.`, vars: best === Infinity ? {} : { best }, tree: { cells: root, kids, notes: notes(), tone }, dial: dial(root, tone, near === null ? null : [i, place(near), 'now']) }
        }
        yield { at: 'done', say: `Every node has looked at its two nearest values below. The smallest difference is ${best}.`, vars: { best }, tree: { cells: root, kids, notes: {}, tone: { kept: done } }, dial: dial(root, { kept: done }) }
        return best
      },
      code: {
        python: `
def smallest_gap(root):
    best = 10 ** 10

    def ends_of(node):
        nonlocal best
        low = high = node.value                  #@ open
        if node.left:
            low, end = ends_of(node.left)
            best = min(best, node.value - end)   #@ left
        if node.right:
            start, high = ends_of(node.right)
            best = min(best, start - node.value)   #@ right
        return low, high                         #@ up

    ends_of(root)
    return best                                  #@ done
`,
        js: `
function smallestGap(root) {
  let best = Infinity;

  function endsOf(node) {
    let low = node.value, high = node.value;     //@ open
    if (node.left) {
      const [from, to] = endsOf(node.left);
      best = Math.min(best, node.value - to);    //@ left
      low = from;
    }
    if (node.right) {
      const [from, to] = endsOf(node.right);
      best = Math.min(best, from - node.value);  //@ right
      high = to;
    }
    return [low, high];                          //@ up
  }

  endsOf(root);
  return best;                                   //@ done
}
`,
        java: `
class Solution {
  static int best;

  static int smallestGap(TreeNode root) {
    best = Integer.MAX_VALUE;
    endsOf(root);
    return best;                                 //@ done
  }

  static int[] endsOf(TreeNode node) {
    int low = node.value, high = node.value;     //@ open
    if (node.left != null) {
      int[] part = endsOf(node.left);
      best = Math.min(best, node.value - part[1]);   //@ left
      low = part[0];
    }
    if (node.right != null) {
      int[] part = endsOf(node.right);
      best = Math.min(best, part[0] - node.value);   //@ right
      high = part[1];
    }
    return new int[] {low, high};                //@ up
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
using namespace std;

pair<int, int> endsOf(TreeNode* node, int& best) {
  int low = node->value, high = node->value;     //@ open
  if (node->left) {
    auto part = endsOf(node->left, best);
    best = min(best, node->value - part.second);   //@ left
    low = part.first;
  }
  if (node->right) {
    auto part = endsOf(node->right, best);
    best = min(best, part.first - node->value);  //@ right
    high = part.second;
  }
  return {low, high};                            //@ up
}

int smallestGap(TreeNode* root) {
  int best = INT_MAX;
  endsOf(root, best);
  return best;                                   //@ done
}
`,
      },
    },
    {
      id: 'neighbours-in-order',
      name: 'Walk in rising order, compare with the last one',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node goes onto the pile once and comes off once, and then it is compared with one other value. The pile never holds more than one way down, h nodes.',
      idea: [
        'Whoever turns the dial of a radio slowly upwards meets the stations in rising order. Only the station `before` can be closer than all the others that were already passed.',
        'A search tree gives this order without sorting: first everything on the left of a node, then the node, then everything on its right. The nodes whose left part is not finished yet wait on a pile.',
        'At each node subtract the value `before` from its value and keep the smallest difference. Then this node is the one before.',
      ],
      right: 'If a third station lies between two others, it is closer to each of them than they are to one another. So the closest pair has no station between it, and its two members come directly one after the other in rising order. The walk compares just these neighbours, and it leaves none of them out.',
      use: 'Whenever a question about a search tree is about values that follow each other. It is short, and it can stop early.',
      views: { tree: { type: 'tree', label: 'tree' }, dial: { type: 'line', label: 'scale, passed from left to right' }, waiting: { type: 'stack', label: 'pile of waiting nodes' } },
      *steps({ root }) {
        const kids = kidsOf(root), waiting = [], passed = []
        let node = 0, before = null, best = Infinity, pair = []
        const vars = () => ({ ...(before === null ? {} : { before: root[before] }), ...(best === Infinity ? {} : { best }) })
        while (node !== null || waiting.length) {
          const from = waiting.length
          for (; node !== null; node = kids[node][0]) waiting.push(node)
          const fresh = waiting.slice(from)
          if (fresh.length) yield { at: 'left', say: `${passed.length ? `Now the right side of ${root[before]}, its lowest first` : 'Pass the stations in rising order. The lowest is on the far left, so go there'}: ${fresh.map((i) => root[i]).join(', ')} ${fresh.length === 1 ? 'waits' : 'wait'}.`, vars: vars(), tree: { cells: root, kids, tone: { kept: passed, now: fresh } }, dial: dial(root, { kept: passed }), waiting: { cells: waiting.map((i) => root[i]) } }
          node = waiting.pop()
          const x = root[node], old = before, gap = old === null ? null : x - root[old], better = gap !== null && gap < best
          if (better) { best = gap; pair = [old, node] }
          passed.push(node)
          before = node
          const tone = { kept: passed.filter((i) => i !== node && i !== old), pair: old === null ? [] : [old], now: [node] }
          yield { at: old === null ? 'step' : better ? ['gap', 'step'] : 'gap', say: old === null ? `${x} is the lowest station. There is none before it, so there is nothing to compare yet.` : `Next comes ${x}. From ${root[old]} to ${x} it is ${gap}. ${better ? `Best so far: ${best}.` : `${best} stays the best.`}`, vars: vars(), tree: { cells: root, kids, tone }, dial: dial(root, tone, old === null ? null : [old, node, 'now']), waiting: { cells: waiting.map((i) => root[i]) } }
          node = kids[node][1]
        }
        yield { at: 'done', say: `All neighbours were compared. The closest two are ${root[pair[0]]} and ${root[pair[1]]}, ${best} apart.`, vars: { best }, tree: { cells: root, kids, tone: { good: pair } }, dial: dial(root, { good: pair }, [...pair, 'good']) }
        return best
      },
      code: {
        python: `
def smallest_gap(root):
    waiting = []
    node, before = root, None
    best = 10 ** 10
    while node or waiting:
        while node:
            waiting.append(node)                 #@ left
            node = node.left                     #@ left
        node = waiting.pop()
        if before is not None:
            best = min(best, node.value - before)   #@ gap
        before = node.value                      #@ step
        node = node.right
    return best                                  #@ done
`,
        js: `
function smallestGap(root) {
  const waiting = [];
  let node = root, before = null, best = Infinity;
  while (node || waiting.length > 0) {
    while (node) {
      waiting.push(node);                        //@ left
      node = node.left;                          //@ left
    }
    node = waiting.pop();
    if (before !== null) {
      best = Math.min(best, node.value - before);   //@ gap
    }
    before = node.value;                         //@ step
    node = node.right;
  }
  return best;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestGap(TreeNode root) {
    Deque<TreeNode> waiting = new ArrayDeque<>();
    TreeNode node = root, before = null;
    int best = Integer.MAX_VALUE;
    while (node != null || !waiting.isEmpty()) {
      while (node != null) {
        waiting.push(node);                      //@ left
        node = node.left;                        //@ left
      }
      node = waiting.pop();
      if (before != null) {
        best = Math.min(best, node.value - before.value);   //@ gap
      }
      before = node;                             //@ step
      node = node.right;
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int smallestGap(TreeNode* root) {
  vector<TreeNode*> waiting;
  TreeNode *node = root, *before = nullptr;
  int best = INT_MAX;
  while (node || !waiting.empty()) {
    while (node) {
      waiting.push_back(node);                   //@ left
      node = node->left;                         //@ left
    }
    node = waiting.back();
    waiting.pop_back();
    if (before) {
      best = min(best, node->value - before->value);   //@ gap
    }
    before = node;                               //@ step
    node = node->right;
  }
  return best;                                   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares each station only with its two children',
      js: `
function smallestGap(root) {
  let best = Infinity;
  const waiting = [root];
  for (const node of waiting) {
    for (const child of [node.left, node.right]) {
      if (!child) continue;
      best = Math.min(best, Math.abs(node.value - child.value));
      waiting.push(child);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Starts with 0 as the value before the first station',
      js: `
function smallestGap(root) {
  let before = 0, best = Infinity;
  function walk(node) {
    if (!node) return;
    walk(node.left);
    best = Math.min(best, node.value - before);
    before = node.value;
    walk(node.right);
  }
  walk(root);
  return best;
}
`,
    },
    {
      name: 'Hands the value before down, but never back up',
      js: `
function smallestGap(root) {
  let best = Infinity;
  function walk(node, before) {
    if (!node) return;
    walk(node.left, before);
    best = Math.min(best, node.value - before);
    walk(node.right, node.value);
  }
  walk(root, -Infinity);
  return best === Infinity ? root.value - root.left.value : best;
}
`,
    },
    {
      name: 'Looks only for the two stations next to the root',
      js: `
function smallestGap(root) {
  let best = Infinity;
  for (let node = root.left; node; node = node.right) best = Math.min(best, root.value - node.value);
  for (let node = root.right; node; node = node.left) best = Math.min(best, node.value - root.value);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing only parent and child', text: 'Two values that follow each other can be many lines apart in the tree. The next one after a node with a right child is the leftmost node of that whole side.', wrong: 'Compares each station only with its two children', shows: { root: [10, 5, 20, null, null, 12] } },
    { title: 'Inventing a value before the first one', text: 'If `before` starts with 0, the lowest station gets a neighbour that does not exist. Use a mark for “none yet”, and compare only from the second station on.', wrong: 'Starts with 0 as the value before the first station', shows: { root: [3, null, 12] } },
    { title: 'Losing the value before on the way back', text: 'If `before` is only an argument of the function, each call has its own copy. What the left part has read last never reaches the node above. All calls have to share one variable.', wrong: 'Hands the value before down, but never back up', shows: { root: [9, 3, 20] } },
    { title: 'Stopping at the root', text: 'The closest pair need not contain the root. Every node has two neighbours in rising order, and each of these distances can be the smallest.', wrong: 'Looks only for the two stations next to the root', shows: { root: [50, 20, null, 18] } },
  ],
  questions: [
    { q: 'Why is it enough to compare neighbours?', a: 'If b lies between a and c, then from a to c is as far as from a to b and from b to c together. So a pair with something in between is never the closest one.' },
    { q: 'What if the tree is not a search tree?', a: 'Then the walk from left to right gives no rising order. Collect all values, sort them by size, in JavaScript with `(a, b) => a - b`, and compare neighbours. That takes O(n log n) steps.' },
    { q: 'Can I get rid of the pile?', a: 'Yes. A recursion hides it in its calls. A walk that borrows empty arrows for the way back does without both, but it changes the tree while it runs.' },
    { q: 'How do I find the two stations and not only their distance?', a: 'Whenever a smaller difference turns up, also write down the two values that made it. The number of steps stays the same.' },
    { q: 'What if stations are added all the time?', a: 'A new value can only make a closer pair with its two neighbours: the next smaller and the next larger value. In a balanced tree both are found in about log₂ n steps.' },
  ],
  related: ['inorder-walk-of-a-tree', 'next-larger-value-in-a-search-tree', 'is-it-a-search-tree'],
}
