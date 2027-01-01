const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// The oak as numbers of places in the list: children, the node above, the level, and the places where an owl sits.
function oak(cells) {
  const kids = cells.map(() => [null, null]), above = [null], level = [0], all = []
  let at = 1
  cells.forEach((v, i) => {
    if (v === null) return
    all.push(i)
    for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) { kids[i][side] = at; above[at] = i; level[at] = level[i] + 1 } at++ }
  })
  return { kids, above, level, all, ends: all.filter((i) => kids[i][0] === null && kids[i][1] === null), deepest: Math.max(...all.map((i) => level[i])) }
}
// An oak with n nodes, filled level by level. pick(k) says on which sides of node k something grows.
function grown(r, n, pick) {
  const cells = [r.int(0, 1000)]
  let made = 1
  for (let k = 0; made < n; k++) {
    let pair = pick(k)
    if (made === k + 1 && !pair[0] && !pair[1]) pair = [true, false]
    for (const side of pair) { const there = side && made < n; cells.push(there ? r.int(0, 1000) : null); made += there ? 1 : 0 }
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}

export default {
  rank: 12009,
  title: 'Pairs of leaves close to each other',
  also: ['number of good leaf node pairs', 'leaf pairs within a distance', 'count leaf pairs with distance at most d'],
  level: 'hard',
  sections: ['tree-techniques'],
  parts: { 'binary-trees': 'ancestors-and-distances' },
  tags: ['tree', 'depth-first search', 'counting', 'prefix sums'],
  topics: ['trees', 'graph-traversal'],
  about: 'An owl sits on every leaf of a tree. Count the pairs with at most d lines between them.',

  task: [
    'An old oak forks again and again, each time into at most two branches, one on the left and one on the right. At every end where nothing grows on sits an owl. Two owls can talk if the way from one to the other, along the wood, is at most `d` pieces long. One piece leads from a node to the next one.',
    'Return how many pairs of owls can talk.',
    'The trunk begins at `root`, which the drawings show at the top. The numbers in the nodes are only names. In the samples every node is followed, one level later, by what grows on its two sides, and `null` says that nothing does.',
  ],
  call: {
    name: 'talkingPairs',
    takes: {
      root: { type: 'tree', label: 'The oak, level by level', min: 0, max: 1000, least: 1, upTo: 50000, most: 11 },
      d: { type: 'int', label: 'Longest way, in pieces', min: 1, max: 50 },
    },
    gives: 'int',
  },
  examples: [
    { in: { root: [1, 2, 3, 4, 5, null, 6, null, null, 7, 8, 9], d: 5 }, out: 4, why: 'Owls sit on 4, 7, 8 and 9. From 7 to 8 it is 2 pieces, from 4 to 7 or 8 it is 3, and from 4 to 9 it is 5. From 7 or 8 to 9 it would be 6, which is too far.' },
    { in: { root: [5, 3, 8], d: 2 }, out: 1, why: 'From 3 up to 5 and down to 8 it is exactly 2 pieces, and that is allowed.' },
    { in: { root: [4, null, 2], d: 1 }, out: 0, why: 'A branch grows on 4, so no owl sits there. The owl on 2 is alone.' },
  ],
  limits: [
    { is: '1 to 50,000 nodes', so: 'Up to 25,000 owls make more than 300 million pairs, too many to look at each. And the oak can have 50,000 levels, too many for a recursion.' },
    { is: '`d` from 1 to 50', so: 'Owls more than 50 pieces below a node never matter there. What a node has to remember stays short.' },
  ],
  hints: [
    'The way between two owls goes up to one node and down again on the other side. How long is it, if you know how far each of the two is below that node?',
    'Every pair has exactly one such turning point. What would a node have to know about its left and its right side to count the pairs that turn there?',
    'Names do not matter, only how many owls sit how deep. What happens to this list one piece further up? And for an owl x pieces below on the left, which part of the list on the right fits?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the oak, owls sit at the ends' } },
    *steps({ root: cells }) {
      const o = oak(cells), at = (...names) => names.map((x) => cells.indexOf(x)), draw = (say, tone, notes = {}) => ({ say, tree: { cells, tone, notes } })
      yield draw('Nothing grows on 4, 7, 8 and 9. Owls sit there, four of them, which makes six pairs.', { pair: o.ends })
      yield draw('From 7 to 8 the way turns at 5. Up 1 piece and down 1 piece, 2 in all.', { now: at(7, 5, 8) })
      yield draw('From 4 to 7 it turns at 2, 1 piece up and 2 down. The way to 8 is as long.', { now: at(4, 2, 5, 7), pair: at(8) })
      yield draw('From 4 to 9 it turns at 1: 2 up and 3 down, so 5. That is still allowed.', { now: at(4, 2, 1, 3, 6, 9) })
      yield draw('From 7 to 9 it is 3 up and 3 down. 6 pieces are too many, and from 8 it is the same.', { bad: at(7, 5, 2, 1, 3, 6, 9), pair: at(8) })
      yield draw('So 4 of the 6 pairs can talk.', { good: o.ends })
    },
  },
  hidden: [
    { name: 'A single node', in: { root: [0], d: 1 }, breaks: 'Pairing an owl with itself. There is one owl, at the trunk, and nobody else.' },
    { name: 'A trunk with one side only', in: { root: [7, 3, null, 5, 6], d: 3 }, breaks: 'Calling every node with a single line an end. 7 has one too, but something grows on it.', catches: ['Puts an owl on a trunk with one branch'] },
    { name: 'Two nests far from the trunk', in: { root: [6, 3, 4, 8, 1, 2, null, null, null, null, null, 7, 5], d: 2 }, breaks: 'Counting only ways over the trunk. 8 and 1 turn at 3, and 7 and 5 turn at 2.', catches: ['Counts only the ways over the trunk', 'Measures every way over the trunk'] },
    { name: 'Deep below a long trunk', in: { root: [1, 2, null, 3, null, 4, null, 5, null, 6, 7], d: 2 }, breaks: 'Adding the count of a branch again at each node above it. There is one pair, and five nodes lie above it.', catches: ['Counts a pair again at each node above', 'Measures every way over the trunk'] },
    { name: 'More pieces than the oak has', in: { root: [2, 4, 6, 8, null, 1, 3], d: 50 }, breaks: 'Lists that are as long as the oak is deep, asked for a place 50 pieces below. Here all three owls can talk.', catches: ['Counts only the ways over the trunk'] },
    { name: 'One piece too long', in: { root: [1, 2, 3, 4, null, null, 5, 6, null, null, 7], d: 5 }, breaks: 'Mixing up pieces and levels. Both owls are on level 4, and the way has 6 pieces.' },
    { name: 'Exactly as long as allowed', in: { root: [1, 2, 3, null, null, 4, null, 5, null, 6], d: 5 }, breaks: 'Counting the nodes on the way. From 2 to 6 there are 6 nodes, but only 5 pieces.', catches: ['Counts the nodes on the way'] },
    { name: 'Largest size, all can talk', size: 50000, make: (r, n) => ({ root: grown(r, n, () => [true, true]), d: 50 }), want: ({ root }) => { const ends = Math.ceil(root.length / 2); return (ends * (ends - 1)) / 2 }, breaks: 'A walk from each owl. From everywhere all 50,000 nodes are in reach, and there are 25,000 owls.', catches: ['walk-from-each-owl', 'Counts a pair again at each node above'] },
    { name: 'Largest size, an owl at every height', size: 50000, make: (r, n) => ({ root: grown(r, n, (k) => (k === 0 || k % 2 ? [true, true] : [false, false])), d: 20 }), breaks: 'A recursion from node to node, 25,000 calls deep. And lists that are not cut off after `d` places grow with the height.', catches: ['Counts only the ways over the trunk'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Wrong turns in some corner of a large oak: single branches, thick and thin parts, owls at all depths.', catches: ['Counts the nodes on the way', 'Measures every way over the trunk'] },
    { name: 'Largest size, no fork at all', size: 50000, make: (r, n) => ({ root: grown(r, n, (k) => [k % 7 < 3, k % 7 > 2]), d: 50 }), want: () => 0, breaks: 'Again the recursion, now 50,000 calls deep. One owl sits at the very end and has nobody to talk to.' },
  ],
  random(r, n = r.int(1, 11)) {
    if (n <= 11) return { root: r.tree(n).map((v, i) => (v === null ? null : (i * 7) % 100)), d: r.int(1, 7) }
    return { root: grown(r, n, () => r.pick([[true, true], [true, true], [true, true], [true, false], [false, true], [false, false], [false, false]])), d: r.int(6, 9) }
  },
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => i % 1000), d: 50 }),

  approaches: [
    {
      id: 'walk-from-each-owl',
      name: 'Walk from every owl',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are up to n / 2 owls, and in a broad oak each one reaches nearly all n nodes within `d` pieces.',
      idea: [
        'Start at an owl and walk in all directions, up as well as down, but never straight back. Count the pieces and stop when `d` of them are used up. Each other owl you meet on the way can talk to this one.',
        'To walk up you need to know the node above, so note it for every node first. If you start once from every owl, each pair is found from both ends. Halve the sum in the end.',
      ],
      right: 'In a tree exactly one way without turning back leads from one node to another. So the walk meets every other owl at most once, and it meets it with the real length of the way. It meets those with a way of at most `d` and no others. Every pair is counted by both of its owls, so half of the sum is right.',
      use: 'When `d` is so small that only a few nodes are in reach, or to check a faster way.',
      views: { tree: { type: 'tree', label: 'the oak, below: pieces from the owl' }, found: { type: 'grid', label: 'owls found from each owl' } },
      *steps({ root: cells, d }) {
        const o = oak(cells), found = o.ends.map(() => ''), tops = o.ends.map((i) => cells[i])
        yield { at: 'above', say: `Note for each node which one is above it. ${o.ends.length === 1 ? 'One owl sits' : `${o.ends.length} owls sit`} at the ${o.ends.length === 1 ? 'end' : 'ends'} of the oak.`, vars: { sum: 0 }, tree: { cells, tone: { pair: o.ends } }, found: { rows: [found], top: tops } }
        let sum = 0
        for (const [k, start] of o.ends.entries()) {
          const far = { [start]: 0 }, seen = [start]
          for (const i of seen) if (far[i] < d) for (const j of [o.above[i], ...o.kids[i]]) if (j !== null && !(j in far)) { far[j] = far[i] + 1; seen.push(j) }
          const met = o.ends.filter((i) => i !== start && i in far), rest = o.ends.length - 1 - met.length
          found[k] = met.length
          sum += met.length
          yield { at: ['start', 'step', ...(met.length ? ['meet'] : [])], say: `From ${cells[start]}, up to ${many(d, 'piece')} far: ${met.length ? `the walk meets ${and(met.map((i) => cells[i]))}` : 'the walk meets no other owl'}.${rest ? ` ${rest === 1 ? 'One is' : `${['Two', 'Three', 'Four', 'Five'][rest - 2] ?? rest} are`} too far away.` : ''}`, vars: { sum }, tree: { cells, tone: { now: [start], kept: seen.filter((i) => i !== start && !met.includes(i)), good: met }, notes: far }, found: { rows: [found], top: tops, tone: { now: [[0, k]] } } }
        }
        yield { at: 'half', say: `Every pair was found from both sides. Half of ${sum} is ${sum / 2}.`, vars: { sum }, tree: { cells, tone: { good: o.ends } }, found: { rows: [found], top: tops, tone: { good: o.ends.map((_, k) => [0, k]) } } }
        return sum / 2
      },
      code: {
        python: `
def talking_pairs(root, d):
    above = {root: None}                                  #@ above
    nodes = [root]
    for node in nodes:
        for child in (node.left, node.right):
            if child:
                above[child] = node                       #@ above
                nodes.append(child)
    found = 0
    for owl in nodes:
        if owl.left or owl.right:
            continue
        waiting = [(owl, None, 0)]                        #@ start
        while waiting:
            node, back, way = waiting.pop()               #@ step
            if node is not owl and not node.left and not node.right:
                found += 1                                #@ meet
            if way < d:
                for onward in (above[node], node.left, node.right):       #@ step
                    if onward and onward is not back:                     #@ step
                        waiting.append((onward, node, way + 1))           #@ step
    return found // 2                                     #@ half
`,
        js: `
function talkingPairs(root, d) {
  const above = new Map([[root, null]]);                  //@ above
  const nodes = [root];
  for (const node of nodes) {
    for (const child of [node.left, node.right]) {
      if (!child) continue;
      above.set(child, node);                             //@ above
      nodes.push(child);
    }
  }
  let found = 0;
  for (const owl of nodes) {
    if (owl.left || owl.right) continue;
    const waiting = [[owl, null, 0]];                     //@ start
    while (waiting.length > 0) {
      const [node, back, way] = waiting.pop();            //@ step
      if (node !== owl && !node.left && !node.right) found++;     //@ meet
      if (way === d) continue;
      for (const onward of [above.get(node), node.left, node.right]) {    //@ step
        if (onward && onward !== back) waiting.push([onward, node, way + 1]);   //@ step
      }
    }
  }
  return found / 2;                                       //@ half
}
`,
        java: `
import java.util.*;

class Solution {
  static class Stop {
    final TreeNode node, back;
    final int way;

    Stop(TreeNode node, TreeNode back, int way) {
      this.node = node;
      this.back = back;
      this.way = way;
    }
  }

  static int talkingPairs(TreeNode root, int d) {
    Map<TreeNode, TreeNode> above = new IdentityHashMap<>();       //@ above
    List<TreeNode> nodes = new ArrayList<>(List.of(root));
    for (int i = 0; i < nodes.size(); i++) {
      TreeNode node = nodes.get(i);
      for (TreeNode child : new TreeNode[] {node.left, node.right}) {
        if (child == null) continue;
        above.put(child, node);                                    //@ above
        nodes.add(child);
      }
    }
    int found = 0;
    for (TreeNode owl : nodes) {
      if (owl.left != null || owl.right != null) continue;
      Deque<Stop> waiting = new ArrayDeque<>();
      waiting.push(new Stop(owl, null, 0));                        //@ start
      while (!waiting.isEmpty()) {
        Stop stop = waiting.pop();                                 //@ step
        TreeNode node = stop.node;
        if (node != owl && node.left == null && node.right == null) found++;     //@ meet
        if (stop.way == d) continue;
        for (TreeNode onward : new TreeNode[] {above.get(node), node.left, node.right}) {  //@ step
          if (onward == null || onward == stop.back) continue;                   //@ step
          waiting.push(new Stop(onward, node, stop.way + 1));                    //@ step
        }
      }
    }
    return found / 2;                                              //@ half
  }
}
`,
        cpp: `
#include <tuple>
#include <unordered_map>
#include <vector>
using namespace std;

int talkingPairs(TreeNode* root, int d) {
  unordered_map<TreeNode*, TreeNode*> above = {{root, nullptr}};   //@ above
  vector<TreeNode*> nodes = {root};
  for (size_t i = 0; i < nodes.size(); i++) {
    TreeNode* node = nodes[i];
    for (TreeNode* child : {node->left, node->right}) {
      if (!child) continue;
      above[child] = node;                                         //@ above
      nodes.push_back(child);
    }
  }
  int found = 0;
  for (TreeNode* owl : nodes) {
    if (owl->left || owl->right) continue;
    vector<tuple<TreeNode*, TreeNode*, int>> waiting;
    waiting.push_back({owl, nullptr, 0});                          //@ start
    while (!waiting.empty()) {
      auto [node, back, way] = waiting.back();                     //@ step
      waiting.pop_back();
      if (node != owl && !node->left && !node->right) found++;     //@ meet
      if (way == d) continue;
      for (TreeNode* onward : {above[node], node->left, node->right}) {    //@ step
        if (onward && onward != back) waiting.push_back({onward, node, way + 1});  //@ step
      }
    }
  }
  return found / 2;                                                //@ half
}
`,
      },
    },
    {
      id: 'counts-per-depth',
      name: 'Count the owls by how deep they sit',
      time: 'O(n · d)', space: 'O(n · d)', growth: false,
      cost: 'Each node builds a list with `d` + 1 places from the lists of its two sides and goes through it once to count.',
      idea: [
        'Look at the node where the way between two owls turns. One owl sits x pieces below it on the left, the other one y pieces below it on the right, and the way is x + y long. So at this node it is enough to know **how many** owls sit how deep on either side.',
        'Begin at the bottom. An end has one owl, 0 pieces away. One piece further up every owl is one piece further away, so the whole list moves on by one place. What falls off behind place `d` can never talk over this node or a higher one.',
        'For the owls x below on the left all those fit that are at most `d` − x below on the right. If x goes down from `d`, this part grows by one place each time. A running total saves you from adding it up again.',
      ],
      right: 'The way between two owls turns at exactly one node, the lowest one that has both below it. There one owl is on the left and the other on the right, so the pair is counted there and nowhere else. It is counted if x + y is at most `d`, and that is the length of its way. The lists are right from the bottom up: an owl in the list of a node is in the list of one of its sides, one place earlier.',
      use: 'For all questions about pairs in a tree that depend on the length of the way: let each node count the pairs that turn there.',
      views: { tree: { type: 'tree', label: 'the oak, below: how far its owls are' }, left: { type: 'row', label: 'owls on the left, place = pieces below' }, right: { type: 'row', label: 'owls on the right' } },
      *steps({ root: cells, d }) {
        const o = oak(cells), wide = Math.min(d, Math.max(1, o.deepest)) + 1, rows = [], notes = {}, done = []
        const moved = (i) => (i === null ? Array(wide).fill(0) : [0, ...rows[i].slice(0, wide - 1)])
        const write = (i) => { const far = rows[i].flatMap((c, k) => Array(c).fill(k)); notes[i] = far.length ? far.join(' ') : '–' }
        const draw = (at, say, pairs, tone, a, b, marks = {}, more = {}) => ({ at, say, vars: { pairs, ...more }, tree: { cells, tone: { kept: done, ...tone }, notes: { ...notes } }, left: { cells: a, tone: marks.left ?? {} }, right: { cells: b, tone: marks.right ?? {} } })
        const none = Array(wide).fill('')
        let pairs = 0, ends = []
        const flush = function* () { if (!ends.length) return; const now = ends; ends = []; yield draw('leaf', `${and(now.map((i) => cells[i]))} ${now.length === 1 ? 'is an end: one owl' : 'are ends: each has one owl'}, 0 pieces away.`, pairs, { now }, none, none); done.push(...now) }
        for (const i of [...o.all].reverse()) {
          const [l, q] = o.kids[i]
          if (l === null && q === null) { rows[i] = [1, ...Array(wide - 1).fill(0)]; write(i); ends.push(i); continue }
          yield* flush()
          const a = moved(l), b = moved(q), both = l !== null && q !== null, name = cells[i]
          rows[i] = a.map((x, k) => x + b[k])
          const lost = [l, q].some((k) => k !== null && rows[k][wide - 1] > 0)
          if (!both) write(i)
          yield draw(both ? 'shift' : ['shift', 'join'], `${name} ${both ? 'has two sides. Seen from here' : `has one side only, so no way turns here. Seen from ${name}`} all owls are one piece further away.${lost ? ` What is more than ${d} away is left out.` : ''}`, pairs, { now: [i], pair: [l, q].filter((k) => k !== null) }, a, b)
          if (both) {
            for (let x = wide - 1; x >= 1; x--) {
              if (!a[x]) continue
              const reach = Math.min(d - x, wide - 1), fit = b.slice(0, reach + 1).reduce((p, c) => p + c, 0), places = b.map((c, k) => k).filter((k) => k >= 1 && k <= reach)
              pairs += a[x] * fit
              yield draw('count', `${many(a[x], 'owl')} ${a[x] === 1 ? 'sits' : 'sit'} ${x} below on the left. ${d - x < 1 ? 'That leaves nothing for the right side' : `On the right up to ${d} − ${x} = ${d - x} is allowed: ${fit ? many(fit, 'owl') : 'nobody'}`}. ${fit ? `${a[x]} · ${fit} = ${a[x] * fit}, in all ${pairs}.` : `It stays at ${pairs}.`}`, pairs, { now: [i] }, a, b, { left: { now: [x] }, right: fit ? { good: places } : { gone: places } }, { x, near: fit })
            }
            write(i)
            yield draw(['add', 'join'], `Now ${name} puts both lists together and passes them on upwards.`, pairs, { now: [i] }, a, b)
          }
          done.push(i)
        }
        yield* flush()
        yield draw('end', `The whole oak is done: ${many(pairs, 'pair')} can talk.`, pairs, { good: o.ends }, none, none)
        return pairs
      },
      code: {
        python: `
def talking_pairs(root, d):
    nodes, left, right = [root], [], []
    for node in nodes:
        for side, child in ((left, node.left), (right, node.right)):
            side.append(len(nodes) if child else 0)
            if child:
                nodes.append(child)
    counts = [None] * len(nodes)
    pairs = 0
    for i in range(len(nodes) - 1, -1, -1):
        if left[i] == 0 and right[i] == 0:
            counts[i] = [1] + [0] * d                            #@ leaf
            continue
        a = [0] + counts[left[i]][:d] if left[i] else None       #@ shift
        b = [0] + counts[right[i]][:d] if right[i] else None     #@ shift
        if a and b:
            near = 0
            for x in range(d, 0, -1):
                near += b[d - x]                                 #@ count
                pairs += a[x] * near                             #@ count
            a = [one + two for one, two in zip(a, b)]            #@ add
        counts[i] = a or b                                       #@ join
        counts[left[i]] = counts[right[i]] = None
    return pairs                                                 #@ end
`,
        js: `
function talkingPairs(root, d) {
  const nodes = [root], left = [], right = [];
  for (const node of nodes) {
    for (const [side, child] of [[left, node.left], [right, node.right]]) {
      side.push(child ? nodes.length : 0);
      if (child) nodes.push(child);
    }
  }
  const counts = nodes.map(() => null);
  const moved = (i) => (i ? [0, ...counts[i].slice(0, d)] : null);
  let pairs = 0;
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (!left[i] && !right[i]) {
      counts[i] = [1, ...new Array(d).fill(0)];           //@ leaf
      continue;
    }
    const a = moved(left[i]), b = moved(right[i]);        //@ shift
    if (a && b) {
      let near = 0;
      for (let x = d; x >= 1; x--) {
        near += b[d - x];                                 //@ count
        pairs += a[x] * near;                             //@ count
      }
      for (let k = 0; k <= d; k++) a[k] += b[k];          //@ add
    }
    counts[i] = a ?? b;                                   //@ join
    counts[left[i]] = counts[right[i]] = null;
  }
  return pairs;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] moved(int[] counts, int d) {
    int[] further = new int[d + 1];
    if (counts != null) System.arraycopy(counts, 0, further, 1, d);      //@ shift
    return further;
  }

  static int talkingPairs(TreeNode root, int d) {
    List<TreeNode> nodes = new ArrayList<>(List.of(root));
    int[] left = new int[50001], right = new int[50001];
    for (int i = 0; i < nodes.size(); i++) {
      TreeNode node = nodes.get(i);
      if (node.left != null) { left[i] = nodes.size(); nodes.add(node.left); }
      if (node.right != null) { right[i] = nodes.size(); nodes.add(node.right); }
    }
    int[][] counts = new int[nodes.size()][];
    int pairs = 0;
    for (int i = nodes.size() - 1; i >= 0; i--) {
      if (left[i] == 0 && right[i] == 0) {
        counts[i] = new int[d + 1];                                      //@ leaf
        counts[i][0] = 1;                                                //@ leaf
        continue;
      }
      int[] a = moved(left[i] > 0 ? counts[left[i]] : null, d);          //@ shift
      int[] b = moved(right[i] > 0 ? counts[right[i]] : null, d);        //@ shift
      int near = 0;
      for (int x = d; x >= 1; x--) {
        near += b[d - x];                                                //@ count
        pairs += a[x] * near;                                            //@ count
      }
      for (int k = 0; k <= d; k++) a[k] += b[k];                         //@ add
      counts[i] = a;                                                     //@ join
      counts[left[i]] = counts[right[i]] = null;
    }
    return pairs;                                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int talkingPairs(TreeNode* root, int d) {
  vector<TreeNode*> nodes = {root};
  vector<int> left, right;
  for (size_t i = 0; i < nodes.size(); i++) {
    TreeNode* node = nodes[i];
    left.push_back(node->left ? nodes.size() : 0);
    if (node->left) nodes.push_back(node->left);
    right.push_back(node->right ? nodes.size() : 0);
    if (node->right) nodes.push_back(node->right);
  }
  vector<vector<int>> counts(nodes.size());
  auto moved = [&](int i) {
    vector<int> further(d + 1);
    if (i) for (int k = 0; k < d; k++) further[k + 1] = counts[i][k];    //@ shift
    return further;
  };
  int pairs = 0;
  for (int i = nodes.size() - 1; i >= 0; i--) {
    if (!left[i] && !right[i]) {
      counts[i].assign(d + 1, 0);                                        //@ leaf
      counts[i][0] = 1;                                                  //@ leaf
      continue;
    }
    vector<int> a = moved(left[i]), b = moved(right[i]);                 //@ shift
    int near = 0;
    for (int x = d; x >= 1; x--) {
      near += b[d - x];                                                  //@ count
      pairs += a[x] * near;                                              //@ count
    }
    for (int k = 0; k <= d; k++) a[k] += b[k];                           //@ add
    if (left[i]) vector<int>().swap(counts[left[i]]);
    if (right[i]) vector<int>().swap(counts[right[i]]);
    counts[i] = move(a);                                                 //@ join
  }
  return pairs;                                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Measures every way over the trunk',
      js: `
function talkingPairs(root, d) {
  const at = [];
  let row = [root], level = 0;
  while (row.length) {
    at[level] = row.filter((x) => !x.left && !x.right).length;
    row = row.flatMap((x) => [x.left, x.right].filter(Boolean));
    level++;
  }
  let pairs = 0;
  for (let a = 0; a < level; a++) for (let b = a; b < level && a + b <= d; b++) pairs += a === b ? (at[a] * (at[a] - 1)) / 2 : at[a] * at[b];
  return pairs;
}
`,
    },
    {
      name: 'Counts only the ways over the trunk',
      js: `
function talkingPairs(root, d) {
  const far = (start) => {
    const at = new Array(d + 1).fill(0);
    let row = start ? [start] : [];
    for (let way = 1; row.length && way <= d; way++) {
      at[way] = row.filter((x) => !x.left && !x.right).length;
      row = row.flatMap((x) => [x.left, x.right].filter(Boolean));
    }
    return at;
  };
  const a = far(root.left), b = far(root.right);
  let pairs = 0;
  for (let x = 1; x <= d; x++) for (let y = 1; x + y <= d; y++) pairs += a[x] * b[y];
  return pairs;
}
`,
    },
    {
      name: 'Counts a pair again at each node above',
      js: `
function talkingPairs(root, d) {
  let total = 0;
  const go = (node) => {
    if (!node) return { counts: new Array(d + 1).fill(0), pairs: 0 };
    if (!node.left && !node.right) return { counts: [1, ...new Array(d).fill(0)], pairs: 0 };
    const one = go(node.left), two = go(node.right);
    const a = [0, ...one.counts.slice(0, d)], b = [0, ...two.counts.slice(0, d)];
    let pairs = one.pairs + two.pairs, near = 0;
    for (let x = d; x >= 1; x--) { near += b[d - x]; pairs += a[x] * near; }
    total += pairs;
    return { counts: a.map((c, k) => c + b[k]), pairs };
  };
  go(root);
  return total;
}
`,
    },
    {
      name: 'Counts the nodes on the way',
      js: `
function talkingPairs(root, d) {
  const all = [root];
  for (const x of all) { if (x.left) all.push(x.left); if (x.right) all.push(x.right); }
  const rows = new Map();
  let pairs = 0;
  for (const x of all.reverse()) {
    if (!x.left && !x.right) { rows.set(x, [1, ...new Array(d).fill(0)]); continue; }
    const [a, b] = [x.left, x.right].map((c) => (c ? [0, ...rows.get(c).slice(0, d)] : new Array(d + 1).fill(0)));
    for (let p = d - 2, near = 0; p > 0; p--) { near += b[d - 1 - p]; pairs += a[p] * near; }
    rows.set(x, a.map((c, k) => c + b[k]));
  }
  return pairs;
}
`,
    },
    {
      name: 'Puts an owl on a trunk with one branch',
      js: `
function talkingPairs(root, d) {
  const all = [root], near = new Map([[root, []]]);
  for (const x of all) for (const c of [x.left, x.right]) if (c) { near.get(x).push(c); near.set(c, [x]); all.push(c); }
  let found = 0;
  for (const owl of all) {
    if (near.get(owl).length > 1) continue;
    const waiting = [[owl, null, 0]];
    while (waiting.length) {
      const [x, back, way] = waiting.pop();
      if (x !== owl && near.get(x).length === 1) found++;
      if (way < d) for (const y of near.get(x)) if (y !== back) waiting.push([y, x, way + 1]);
    }
  }
  return found / 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the two depths from the trunk', text: 'The way between two owls does not have to go over the trunk. It turns at the lowest node above both. Levels counted from the trunk make it longer than it is.', wrong: 'Measures every way over the trunk', shows: { root: [6, 3, 4, 8, 1, 2, null, null, null, null, null, 7, 5], d: 2 } },
    { title: 'Counting for a whole branch at each node', text: 'A node counts only the pairs that turn there, one owl on the left and one on the right. Pairs within one side were counted further down already. If you return sums and also collect them, they come up again at every node above.', wrong: 'Counts a pair again at each node above', shows: { root: [1, 2, null, 3, null, 4, null, 5, null, 6, 7], d: 2 } },
    { title: 'Nodes instead of pieces', text: 'The way from 3 over 5 to 8 has three nodes but only two pieces. Put an owl at 0 in its own list, and each step up adds exactly one piece.', wrong: 'Counts the nodes on the way', shows: { root: [5, 3, 8], d: 2 } },
    { title: 'Calling the trunk an end', text: 'If you turn the oak into a list of neighbours, an end is a node with one neighbour. But the trunk can have only one as well. Ask whether something grows on the node instead.', wrong: 'Puts an owl on a trunk with one branch', shows: { root: [4, null, 2], d: 1 } },
  ],
  questions: [
    { q: 'How do I count the ways that are exactly d long?', a: 'Then only one place fits: for owls x below on the left take those `d` − x below on the right, without a running total. Or count twice with this solution, for `d` and for `d` − 1, and subtract.' },
    { q: 'Can it be done without d in the time?', a: 'Yes, in O(n). Let a node take over the list of its deeper side instead of copying it, and add the shorter list to it. The lists are kept back to front, so that moving on by one place only adds a place at the end, and they hold totals so that a part of them is one subtraction.' },
    { q: 'What if the pieces have different lengths?', a: 'Then one place per length no longer works, because the ways can be long and all different. Keep the lengths sorted, and let the smaller side ask the larger one. Or split the tree at its balance points again and again. Both need about O(n log² n).' },
    { q: 'Why go through the nodes backwards instead of calling a function for both sides?', a: 'The result is the same. But an oak without forks is 50,000 levels high, and so many open calls do not fit on the stack. In a list written level by level, both sides of a node always come after it.' },
  ],
  related: ['count-pairs-at-distance-k', 'longest-way-between-two-nodes', 'nodes-at-distance-k', 'lowest-common-ancestor'],
}
