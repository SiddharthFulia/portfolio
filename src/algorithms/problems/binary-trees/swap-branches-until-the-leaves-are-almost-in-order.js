const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const pairs = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
// The mobile without its gaps: rods and figures numbered level by level, what hangs on each rod, and the rod above.
// Each rod has two ends, so left ends get odd numbers and right ends even ones.
function mobile(cells) {
  const value = [cells[0]], kids = [[]], above = [-1]
  let at = 1
  for (let i = 0; i < value.length; i++) {
    if (at < cells.length && cells[at] !== null) { kids[i] = [value.length, value.length + 1]; value.push(cells[at], cells[at + 1]); kids.push([], []); above.push(i, i) }
    at += 2
  }
  const many = kids.map((k) => (k.length ? 0 : 1))
  for (let i = value.length - 1; i > 0; i--) many[above[i]] += many[i]
  return { value, kids, above, many }
}
// The figures below rod or figure i, from left to right.
const below = ({ kids }, i) => { const out = [], open = [i]; while (open.length) { const x = open.pop(); if (kids[x].length) open.push(kids[x][1], kids[x][0]); else out.push(x) } return out }
const wrongIn = (list) => list.reduce((n, x, i) => n + list.slice(i + 1).filter((y) => y < x).length, 0)
// A mobile for the figures of a list. share(n) says how many of n figures hang on the left end.
function hung(figures, share) {
  const cells = [], open = [figures.length]
  let at = 0
  for (let i = 0; i < open.length; i++) {
    const n = open[i]
    if (n === 0) { cells.push(null); continue }
    cells.push(n === 1 ? figures[at++] : 0)
    if (n === 1) open.push(0, 0)
    else { const left = share(n); open.push(left, n - left) }
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
// The answer for one long line, where a single figure hangs on each left end: from the lowest rod up, with a counter.
function known({ root }) {
  const line = root.filter((v) => v !== null && v > 0), n = line.length, tree = Array(n + 1).fill(0)
  let total = 0
  for (let i = n - 1; i >= 0; i--) {
    let less = 0
    for (let p = line[i]; p; p &= p - 1) less += tree[p]
    total += Math.min(less, n - 1 - i - less)
    for (let p = line[i]; p <= n; p += p & -p) tree[p]++
  }
  return total
}

export default {
  rank: 12024,
  title: 'Swap branches until the leaves are almost in order',
  also: ['tree rotations', 'minimum inversions after swapping subtrees', 'fewest inversions in the leaves of a binary tree', 'rot drzewa'],
  level: 'very hard',
  sections: ['tree-techniques', 'sorting'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'divide and conquer', 'fenwick tree', 'counting'],
  topics: ['trees', 'fenwick-trees'],
  about: 'Turn the rods of a mobile so that its figures hang almost by size. How few pairs stay in the wrong order?',

  task: [
    'A mobile hangs in a hall. At both ends of each rod hangs either a figure or one more rod. The figures have the sizes 1 to n, each size once. In the tree a rod is a node with the number `0` and two branches, and a leaf holds the size of its figure. The `root` is the uppermost rod.',
    'You may turn any rod, as many of them as you like. Its two ends then change places, with everything that hangs there. Inside the two branches nothing changes.',
    'Read the figures from left to right. Two of them are in the **wrong order** if the larger one comes first. Return the fewest pairs in the wrong order that you can reach by turning rods.',
  ],
  call: {
    name: 'fewestWrongPairs',
    takes: { root: { type: 'tree', label: 'Mobile, level by level', min: 0, max: 50000, least: 1, upTo: 99999, most: 13 } },
    gives: 'int',
    valid({ root }) {
      let at = 1
      const sizes = []
      for (const v of root) {
        if (v === null) continue
        const a = root[at] ?? null, b = root[at + 1] ?? null
        at += 2
        if ((a === null) !== (b === null)) return 'Each rod needs something at both of its ends.'
        if (v === 0 && a === null) return 'A rod, 0, cannot hang there with nothing below it.'
        if (v > 0 && a !== null) return 'A figure has nothing below it. Rods are written as 0.'
        if (v > 0) sizes[v] = (sizes[v] ?? 0) + 1
      }
      for (let v = 1; v < sizes.length; v++) if (sizes[v] !== 1) return 'The figures have the sizes 1, 2, 3 and so on, each exactly once.'
      return undefined
    },
  },
  examples: [
    { in: { root: [0, 0, 0, 0, 6, 4, 0, 5, 1, null, null, null, null, 2, 3] }, out: 3, why: 'From left to right hang 5, 1, 6, 4, 2, 3. Turn the rod with 5 and 1, the one with 4 and the uppermost one. Then it is 2, 3, 4, 1, 5, 6, and only 1 comes after three larger figures.' },
    { in: { root: [0, 2, 1] }, out: 0, why: 'One turn, and the figures hang in order.' },
    { in: { root: [0, 2, 0, null, null, 4, 0, null, null, 1, 3] }, out: 1, why: 'The rod with the 4 is turned, and 1, 3, 4 hang in order. The 2 can only come before or after these three. Before them one pair is wrong, 2 and 1.' },
  ],
  limits: [
    { is: '1 to 50,000 figures, and so up to 99,999 nodes', so: 'With up to 49,999 rods nobody can try out all ways to turn them. And comparing every figure with every other one takes over a billion steps.' },
    { is: 'Up to 50,000 levels', so: 'The mobile can be one long line of rods. A recursion gets too deep there, and work that is done again for all figures below each rod adds up.', met: ({ root }) => { const { above } = mobile(root), level = [1]; above.forEach((up, i) => { if (i) level[i] = level[up] + 1 }); return level.at(-1) >= 50000 } },
  ],
  hints: [
    'Take two figures. Which rod do you have to turn so that they change their order? How many such rods are there for one pair?',
    'So each rod can decide by itself. Of all pairs with one figure on each end, count how many are wrong now. The others are wrong after a turn. Which of the two numbers do you take?',
    'The count costs the most if one end holds a single figure and the other thousands. Which side should ask, and how often can one figure be on the asking side?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the mobile' }, line: { type: 'row', label: 'read from left to right', index: false } },
    *steps({ root }) {
      const m = mobile(root), kids = m.kids.map((k) => [...k]), cells = m.value.map((v) => v || '')
      const draw = (say, tone = {}, bad = []) => { const line = below({ kids }, 0); return { say, vars: { wrong: wrongIn(line.map((x) => m.value[x])) }, tree: { cells, kids: kids.map((k) => [...k]), root: 0, tone }, line: { cells: line.map((x) => m.value[x]), tone: { now: line.map((x, k) => k).filter((k) => (tone.now ?? []).includes(line[k])), bad: line.map((x, k) => k).filter((k) => bad.includes(m.value[line[k]])) } } } }
      const turn = (i) => { kids[i].reverse(); return { now: [i, ...below({ kids }, i)] } }
      yield draw('Six figures hang on five rods. Nine pairs are in the wrong order, like 5 and 1, or 6 and 2.')
      yield draw('Turn the rod with 5 and 1. That mends this one pair and changes no other.', turn(3))
      yield draw('Turn the rod with 4 at its left end. Now 2 and 3 hang before 4, and two more pairs are right.', turn(2))
      yield draw('Turn the uppermost rod. Of the nine pairs across it, 6 were wrong. Now it is the other 3.', turn(0))
      yield draw('Three pairs stay wrong: 1 comes after 2, 3 and 4. No other way to turn the rods gives fewer.', {}, [1])
    },
  },
  hidden: [
    { name: 'A single figure', in: { root: [1] }, breaks: 'Expecting a rod. Without one there is no pair, and the answer is 0.' },
    { name: 'Just as many either way', in: { root: [0, 0, 0, 1, 4, 2, 3] }, breaks: 'Waiting for one order that is better. Across the uppermost rod 2 of 4 pairs are wrong, turned or not.' },
    { name: 'The smallest one misleads', in: { root: [0, 0, 0, 1, 0, 2, 0, null, null, 5, 0, null, null, 3, 4, null, null, 6, 7] }, breaks: 'Hanging the side with the smallest figure on the left. Here 1 hangs together with 5, 6 and 7, and the other side is better off in front.', catches: ['Hangs the smallest figure on the left'] },
    { name: 'A heavy one in the group', in: { root: [0, 0, 0, 0, 0, 5, 0, 0, 8, 3, 4, null, null, 6, 7, 1, 2] }, breaks: 'Comparing averages. The 8 lifts the average of 1, 2 and 8 above that of 3 and 4, yet only two of these six pairs are wrong.', catches: ['Compares the averages of both sides'] },
    { name: 'One rod against the others', in: { root: [0, 0, 0, 1, 2, 4, 3] }, breaks: 'Turning all rods or none. Only the one with 4 and 3 has to move.', catches: ['Turns all rods or none'] },
    { name: 'Nothing to turn', in: { root: [0, 1, 0, null, null, 2, 0, null, null, 3, 0, null, null, 4, 5] }, breaks: 'Turning a rod that hangs right already. All five figures are in order, so nothing may be counted.' },
    { name: 'Largest size, broad', size: 50000, make: (r, n) => ({ root: hung(r.shuffle(range(1, n + 1)), (k) => k >> 1) }), breaks: 'Running through all ways to turn the rods, or comparing all figures pair by pair. There are only 17 levels, but over a billion pairs.', catches: ['Hangs the smallest figure on the left', 'Compares the averages of both sides'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Small mistakes with the counts. Long and short branches are mixed here.', catches: ['Counts without turning a rod', 'Never empties the counter'] },
    { name: 'Largest size, one line', size: 50000, make: (r, n) => ({ root: hung(r.shuffle(range(1, n + 1)), () => 1) }), want: known, breaks: 'Merging the sorted figures of both ends at every rod. One is added each time, but all others are copied with it. The levels are too many for a recursion as well.', catches: ['merge-on-the-way-up', 'Turns all rods or none'] },
  ],
  random(r, n = r.int(1, 7)) {
    return { root: hung(r.shuffle(range(1, n + 1)), (k) => (n > 7 && r.chance(0.3) ? r.pick([1, k - 1]) : r.int(1, k - 1))) }
  },
  worst: (n) => ({ root: hung(range(0, n).sort((a, b) => ((a * 7919) % 100003) - ((b * 7919) % 100003)).map((i) => i + 1), (k) => k >> 1) }),

  approaches: [
    {
      id: 'merge-on-the-way-up',
      name: 'Merge sorted figures from rod to rod',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'h is the number of levels. At each rod all figures below it are copied once. With 17 levels that is quick, but on one long line of 49,999 rods it makes over a billion copies.',
      idea: [
        'Two figures meet at exactly one rod: the lowest one that has both below it. Only a turn of this rod changes their order. So look at each rod alone and count the wrong pairs across it. Of `all` pairs across a rod, `wrong` are wrong now and `all − wrong` after a turn. Keep the smaller number.',
        'Sorting by merging gives the counts on the way. Begin at the lowest rods and keep the figures of each branch in a sorted pile. When you merge the piles of both ends, take the right ones one after the other: whatever is still in the left pile then is larger, and hangs before it.',
      ],
      right: 'Each pair is counted at the one rod where its figures part, so the sum over all rods is the number of wrong pairs. What a rod does has no effect on pairs that meet elsewhere, so every rod may pick its smaller number without asking the others. And sorting a pile loses nothing: for the pairs further up it only matters which figures are in it.',
      use: 'When the branches are about equally long. Then it is the quickest way, and a short one.',
      views: { tree: { type: 'tree', label: 'the mobile, below: wrong pairs that stay' }, piles: { type: 'grid', label: 'sorted piles of both ends' } },
      *steps({ root }) {
        const m = mobile(root), kids = m.kids.map((k) => [...k]), cells = m.value.map((v) => v || ''), pile = m.value.map((v) => [v]), notes = {}, kept = []
        let total = 0
        const more = []
        const wide = Math.max(1, ...m.kids.flat().map((i) => m.many[i]))
        const draw = (at, say, vars, tone, piles) => ({ at, say, vars, tree: { cells, kids: kids.map((k) => [...k]), root: 0, tone, notes: { ...notes } }, ...(piles && { piles }) })
        const grid = (a, b, tone) => ({ rows: [a, b].map((p) => [...p, ...Array(wide - p.length).fill('')]), left: ['left end', 'right end'], tone })
        yield draw('begin', m.value.length === 1 ? 'A single figure and no rod, so there is no pair.' : 'Each figure is a pile of its own. Begin at the lowest rods.', { total }, {})
        for (let i = m.value.length - 2; i > 0; i -= 2) {
          const up = m.above[i], a = pile[i], b = pile[i + 1], all = a.length * b.length, one = { pair: below(m, i), good: below(m, i + 1), now: [up], kept: kept.filter((x) => !below(m, up).includes(x)) }
          let wrong = 0
          b.forEach((v, k) => {
            const still = range(0, a.length).filter((x) => a[x] > v)
            wrong += still.length
            one.now = [up]
            const ends = k === b.length - 1, turned = all - wrong
            const first = `${v} from the right: ${still.length ? `${and(still.map((x) => a[x]))} on the left ${still.length === 1 ? 'is' : 'are'} larger.` : 'nothing on the left is larger.'}`
            if (!ends) return void more.push(draw('take', first, { wrong, total }, { ...one }, grid(a, b, { now: [[1, k]], bad: still.map((x) => [0, x]), gone: range(0, k).map((x) => [1, x]) })))
            total += Math.min(wrong, turned)
            notes[up] = Math.min(wrong, turned)
            const decide = turned < wrong ? `${wrong} of ${all} wrong, so turn the rod: ${turned}.` : `${wrong} of ${all} wrong, leave it.`
            if (turned < wrong) kids[up].reverse()
            more.push(draw(['take', 'scale'], `${first} ${decide}`, { wrong, total }, { ...one }, grid(a, b, { now: [[1, k]], bad: still.map((x) => [0, x]), gone: range(0, k).map((x) => [1, x]) })))
          })
          yield* more.splice(0)
          pile[up] = [...a, ...b].sort((x, y) => x - y)
          kept.push(i, i + 1)
        }
        yield draw('end', `Each rod has taken its smaller number. Together ${pairs(total)} stay${total === 1 ? 's' : ''} in the wrong order.`, { total }, { good: range(0, m.value.length) })
        return total
      },
      code: {
        python: `
def fewest_wrong_pairs(root):
    nodes, above = [root], [-1]
    for i, node in enumerate(nodes):
        if node.left:
            nodes += [node.left, node.right]
            above += [i, i]
    piles = [[node.value] for node in nodes]                     #@ begin
    total = 0
    for i in range(len(nodes) - 2, 0, -2):
        a, b = piles[i], piles[i + 1]
        joined, wrong, x = [], 0, 0
        for size in b:
            while x < len(a) and a[x] < size:
                joined.append(a[x])
                x += 1
            wrong += len(a) - x                                  #@ take
            joined.append(size)
        joined += a[x:]
        total += min(wrong, len(a) * len(b) - wrong)             #@ scale
        piles[above[i]] = joined
        piles[i] = piles[i + 1] = None
    return total                                                 #@ end
`,
        js: `
function fewestWrongPairs(root) {
  const nodes = [root], above = [-1];
  for (let i = 0; i < nodes.length; i++) {
    if (!nodes[i].left) continue;
    nodes.push(nodes[i].left, nodes[i].right);
    above.push(i, i);
  }
  const piles = nodes.map((node) => [node.value]);               //@ begin
  let total = 0;
  for (let i = nodes.length - 2; i > 0; i -= 2) {
    const a = piles[i], b = piles[i + 1], joined = [];
    let wrong = 0, x = 0;
    for (const size of b) {
      while (x < a.length && a[x] < size) joined.push(a[x++]);
      wrong += a.length - x;                                     //@ take
      joined.push(size);
    }
    while (x < a.length) joined.push(a[x++]);
    total += Math.min(wrong, a.length * b.length - wrong);       //@ scale
    piles[above[i]] = joined;
    piles[i] = piles[i + 1] = null;
  }
  return total;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWrongPairs(TreeNode root) {
    List<TreeNode> nodes = new ArrayList<>(List.of(root));
    List<Integer> above = new ArrayList<>(List.of(-1));
    List<List<Integer>> piles = new ArrayList<>();
    for (int i = 0; i < nodes.size(); i++) {
      TreeNode node = nodes.get(i);
      piles.add(List.of(node.value));                            //@ begin
      if (node.left == null) continue;
      nodes.addAll(List.of(node.left, node.right));
      above.addAll(List.of(i, i));
    }
    int total = 0;
    for (int i = nodes.size() - 2; i > 0; i -= 2) {
      List<Integer> a = piles.get(i), b = piles.get(i + 1), joined = new ArrayList<>();
      int wrong = 0, x = 0;
      for (int size : b) {
        while (x < a.size() && a.get(x) < size) joined.add(a.get(x++));
        wrong += a.size() - x;                                   //@ take
        joined.add(size);
      }
      while (x < a.size()) joined.add(a.get(x++));
      total += Math.min(wrong, a.size() * b.size() - wrong);     //@ scale
      piles.set(above.get(i), joined);
      piles.set(i, null);
      piles.set(i + 1, null);
    }
    return total;                                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestWrongPairs(TreeNode* root) {
  vector<TreeNode*> nodes = {root};
  vector<int> above = {-1};
  vector<vector<int>> piles;
  for (int i = 0; i < (int)nodes.size(); i++) {
    TreeNode* node = nodes[i];
    piles.push_back({node->value});                              //@ begin
    if (!node->left) continue;
    nodes.insert(nodes.end(), {node->left, node->right});
    above.insert(above.end(), {i, i});
  }
  int total = 0;
  for (int i = (int)nodes.size() - 2; i > 0; i -= 2) {
    vector<int> a = move(piles[i]), b = move(piles[i + 1]), joined;
    int wrong = 0, x = 0, many = a.size();
    for (int size : b) {
      while (x < many && a[x] < size) joined.push_back(a[x++]);
      wrong += many - x;                                         //@ take
      joined.push_back(size);
    }
    joined.insert(joined.end(), a.begin() + x, a.end());
    total += min(wrong, many * (int)b.size() - wrong);           //@ scale
    piles[above[i]] = move(joined);
  }
  return total;                                                  //@ end
}
`,
      },
    },
    {
      id: 'smaller-branch-asks',
      name: 'Only the smaller branch asks',
      time: 'O(n · log² n)', space: 'O(n)',
      cost: 'A figure asks only where its branch is the smaller one. After that it belongs to a branch at least twice as large, so it asks at most 15 times. Each question is two sums in a Fenwick tree.',
      idea: [
        'For the pairs across a rod it is enough if one side asks: how many on the other side are smaller than I? So let the branch with fewer figures ask. On a long line that is a single figure at each rod, no matter how many hang at the other end.',
        'Lay all figures on a line from left to right. Every branch is then a range without gaps. Go through the sizes from 1 upwards and mark the place of each figure after it has asked. What is marked in a range at that moment are just the smaller figures there, and a Fenwick tree counts them quickly.',
        'To find the rods where a figure asks, without walking up the whole mobile, note for each node the next branch above it that is the smaller one. In the end each rod has one count, `less`. Either `less` or `all − less` of its pairs are wrong, and a turn exchanges the two.',
      ],
      right: 'When the figure of size v asks, exactly the sizes 1 to v − 1 are marked, so the count in the other range is right. Each pair across a rod has one figure in the smaller branch, so it is counted once. Which side asks does not matter for the answer: from the other side you would get `all − less`, and the smaller of the two numbers is the same.',
      use: 'For counts between two branches in any tree: “always walk through the smaller side” makes a sum over all levels short, also in the longest line.',
      views: { tree: { type: 'tree', label: 'the mobile, below: smaller ones found' }, line: { type: 'row', label: 'all figures on a line, marked so far', index: false } },
      *steps({ root }) {
        const m = mobile(root), n = m.many[0], cells = m.value.map((v) => v || ''), line = below(m, 0), first = [0], asks = [0], less = {}, marked = []
        for (let i = 1; i < m.value.length; i++) {
          const other = i % 2 ? i + 1 : i - 1, up = m.above[i]
          first[i] = first[up] + (i % 2 ? 0 : m.many[i - 1])
          asks[i] = m.many[i] < m.many[other] || (m.many[i] === m.many[other] && i % 2) ? i : asks[up]
        }
        const draw = (at, say, vars, tone, row = {}) => ({ at, say, vars, tree: { cells, kids: m.kids, root: 0, tone: { kept: [...marked], ...tone }, notes: { ...less } }, line: { cells: line.map((x) => m.value[x]), tone: { kept: marked.map((x) => line.indexOf(x)), ...row } } })
        const few = range(1, m.value.length).filter((i) => asks[i] === i)
        yield draw('split', few.length ? 'At each rod the smaller branch asks. If both are equal, the left one does. These branches are in colour.' : 'A single figure and no rod, so nobody has to ask.', {}, few.length ? { pair: few } : {})
        for (let v = 1; v <= n; v++) {
          const leaf = m.value.indexOf(v), rods = []
          for (let i = asks[leaf]; i; i = asks[m.above[i]]) rods.push(i)
          for (const i of rods) {
            const other = i % 2 ? i + 1 : i - 1, up = m.above[i], there = below(m, other), found = there.filter((x) => marked.includes(x))
            less[up] = (less[up] ?? 0) + found.length
            yield draw(first[other] ? ['ask', 'before'] : 'ask', `${v} asks ${there.length === 1 ? 'the figure' : `the ${there.length} figures`} at the other end: ${found.length ? `${and(found.map((x) => m.value[x]).sort((a, b) => a - b))} ${found.length === 1 ? 'is' : 'are'} smaller.` : 'nothing smaller is marked there.'}`, { size: v }, { now: [up, leaf], pair: there.filter((x) => !found.includes(x)), good: found }, { now: [line.indexOf(leaf)], pair: there.filter((x) => !found.includes(x)).map((x) => line.indexOf(x)), good: found.map((x) => line.indexOf(x)) })
          }
          marked.push(leaf)
          yield draw('mark', `${rods.length ? `${v} has asked everywhere it must.` : `${v} never hangs in a smaller branch, so it asks nobody.`} Mark its place.`, { size: v }, { now: [leaf] }, { now: [line.indexOf(leaf)] })
        }
        const sums = []
        for (let i = 1; i < m.value.length; i += 2) { const all = m.many[i] * m.many[i + 1], up = m.above[i]; sums.push(Math.min(less[up], all - less[up])); less[up] = `${less[up]} of ${all}` }
        const total = sums.reduce((s, x) => s + x, 0)
        yield draw(['scale', 'end'], sums.length ? `“3 of 9” means: 3 pairs are wrong one way round, 6 the other way. ${sums.length === 1 ? 'The smaller number' : `The smaller numbers ${sums.length > 8 ? 'together' : sums.join(' + ')}`} give${sums.length === 1 ? 's' : ''} ${total}.`.replace('“3 of 9” means: 3 pairs are wrong one way round, 6 the other way.', () => { const k = m.above[1], [x, , all] = less[k].split(' '); return `At the top, ${less[k]} means: ${pairs(Number(x))} wrong one way round, ${all - x} the other way.` }) : 'Without a rod no pair is wrong: 0.', { total }, { kept: [], good: range(0, m.value.length).filter((i) => m.kids[i].length || n === 1) }, { kept: [] })
        return total
      },
      code: {
        python: `
def fewest_wrong_pairs(root):
    nodes, above = [root], [0]
    for i, node in enumerate(nodes):
        if node.left:                        # left ends get odd numbers
            nodes += [node.left, node.right]
            above += [i, i]
    many = [0 if node.left else 1 for node in nodes]
    for i in range(len(nodes) - 1, 0, -1):
        many[above[i]] += many[i]
    first, asks, leaf_of = [0] * len(nodes), [0] * len(nodes), [0] * (many[0] + 1)
    for i, node in enumerate(nodes):
        if i:
            other = i + 1 if i % 2 else i - 1
            first[i] = first[above[i]] + (0 if i % 2 else many[other])
            smaller = many[i] < many[other] or many[i] == many[other] and i % 2
            asks[i] = i if smaller else asks[above[i]]           #@ split
        if not node.left:
            leaf_of[node.value] = i
    tree, less = [0] * (many[0] + 1), [0] * len(nodes)
    for size in range(1, many[0] + 1):
        i = asks[leaf_of[size]]
        while i:
            other = i + 1 if i % 2 else i - 1
            start, end = first[other], first[other] + many[other]
            found = 0
            while end:
                found += tree[end]                               #@ ask
                end &= end - 1
            while start:
                found -= tree[start]                             #@ before
                start &= start - 1
            less[above[i]] += found                              #@ ask
            i = asks[above[i]]
        place = first[leaf_of[size]] + 1
        while place <= many[0]:
            tree[place] += 1                                     #@ mark
            place += place & -place
    total = 0
    for i in range(1, len(nodes), 2):
        found, all_pairs = less[above[i]], many[i] * many[i + 1]
        total += min(found, all_pairs - found)                   #@ scale
    return total                                                 #@ end
`,
        js: `
function fewestWrongPairs(root) {
  const nodes = [root], above = [0];
  for (let i = 0; i < nodes.length; i++) {
    if (!nodes[i].left) continue;
    nodes.push(nodes[i].left, nodes[i].right); // left ends get odd numbers
    above.push(i, i);
  }
  const many = nodes.map((node) => (node.left ? 0 : 1));
  for (let i = nodes.length - 1; i > 0; i--) many[above[i]] += many[i];
  const n = many[0], first = [0], asks = [0], leafOf = [];
  nodes.forEach((node, i) => {
    if (i > 0) {
      const other = i % 2 ? i + 1 : i - 1;
      first[i] = first[above[i]] + (i % 2 ? 0 : many[other]);
      const smaller = many[i] < many[other] || (many[i] === many[other] && i % 2);
      asks[i] = smaller ? i : asks[above[i]];                    //@ split
    }
    if (!node.left) leafOf[node.value] = i;
  });
  const tree = new Array(n + 1).fill(0), less = nodes.map(() => 0);
  const upTo = (place) => {
    let sum = 0;
    for (; place > 0; place &= place - 1) sum += tree[place];
    return sum;
  };
  for (let size = 1; size <= n; size++) {
    const leaf = leafOf[size];
    for (let i = asks[leaf]; i > 0; i = asks[above[i]]) {
      const other = i % 2 ? i + 1 : i - 1;
      less[above[i]] += upTo(first[other] + many[other]) - upTo(first[other]); //@ ask before
    }
    for (let p = first[leaf] + 1; p <= n; p += p & -p) tree[p]++; //@ mark
  }
  let total = 0;
  for (let i = 1; i < nodes.length; i += 2) {
    const found = less[above[i]];
    total += Math.min(found, many[i] * many[i + 1] - found);     //@ scale
  }
  return total;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestWrongPairs(TreeNode root) {
    List<TreeNode> nodes = new ArrayList<>(List.of(root));
    int[] above = new int[100000], many = new int[100000], first = new int[100000];
    int[] asks = new int[100000], leafOf = new int[50001], less = new int[100000];
    for (int i = 0; i < nodes.size(); i++) {
      TreeNode node = nodes.get(i);
      if (node.left == null) { many[i] = 1; leafOf[node.value] = i; continue; }
      above[nodes.size()] = above[nodes.size() + 1] = i; // left ends get odd numbers
      nodes.addAll(List.of(node.left, node.right));
    }
    for (int i = nodes.size() - 1; i > 0; i--) many[above[i]] += many[i];
    for (int i = 1; i < nodes.size(); i++) {
      int other = i % 2 == 1 ? i + 1 : i - 1;
      first[i] = first[above[i]] + (i % 2 == 1 ? 0 : many[other]);
      boolean smaller = many[i] < many[other] || (many[i] == many[other] && i % 2 == 1);
      asks[i] = smaller ? i : asks[above[i]];                    //@ split
    }
    int n = many[0];
    int[] tree = new int[n + 1];
    for (int size = 1; size <= n; size++) {
      int leaf = leafOf[size];
      for (int i = asks[leaf]; i > 0; i = asks[above[i]]) {
        int other = i % 2 == 1 ? i + 1 : i - 1;
        int start = first[other], end = start + many[other];
        less[above[i]] += upTo(tree, end) - upTo(tree, start);   //@ ask before
      }
      for (int p = first[leaf] + 1; p <= n; p += p & -p) tree[p]++; //@ mark
    }
    int total = 0;
    for (int i = 1; i < nodes.size(); i += 2) {
      int found = less[above[i]];
      total += Math.min(found, many[i] * many[i + 1] - found);   //@ scale
    }
    return total;                                                //@ end
  }

  static int upTo(int[] tree, int place) {
    int sum = 0;
    for (; place > 0; place &= place - 1) sum += tree[place];
    return sum;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestWrongPairs(TreeNode* root) {
  vector<TreeNode*> nodes = {root};
  vector<int> above = {0};
  for (int i = 0; i < (int)nodes.size(); i++) {
    TreeNode* node = nodes[i];
    if (!node->left) continue;
    nodes.insert(nodes.end(), {node->left, node->right}); // left ends get odd numbers
    above.insert(above.end(), {i, i});
  }
  int size = nodes.size();
  vector<int> many(size), first(size), asks(size), less(size);
  for (int i = size - 1; i >= 0; i--) {
    if (!nodes[i]->left) many[i] = 1;
    if (i > 0) many[above[i]] += many[i];
  }
  int n = many[0];
  vector<int> leafOf(n + 1), tree(n + 1);
  for (int i = 0; i < size; i++) {
    if (!nodes[i]->left) leafOf[nodes[i]->value] = i;
    if (i == 0) continue;
    int other = i % 2 ? i + 1 : i - 1;
    first[i] = first[above[i]] + (i % 2 ? 0 : many[other]);
    bool smaller = many[i] < many[other] || (many[i] == many[other] && i % 2);
    asks[i] = smaller ? i : asks[above[i]];                      //@ split
  }
  auto upTo = [&](int place) {
    int sum = 0;
    for (; place > 0; place &= place - 1) sum += tree[place];
    return sum;
  };
  for (int figure = 1; figure <= n; figure++) {
    int leaf = leafOf[figure];
    for (int i = asks[leaf]; i > 0; i = asks[above[i]]) {
      int other = i % 2 ? i + 1 : i - 1;
      less[above[i]] += upTo(first[other] + many[other]) - upTo(first[other]); //@ ask before
    }
    for (int p = first[leaf] + 1; p <= n; p += p & -p) tree[p]++; //@ mark
  }
  int total = 0;
  for (int i = 1; i < size; i += 2) {
    int found = less[above[i]];
    total += min(found, many[i] * many[i + 1] - found);          //@ scale
  }
  return total;                                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts without turning a rod',
      js: `
function fewestWrongPairs(root) {
  const line = [], open = [root];
  while (open.length) { const x = open.pop(); if (x.left) open.push(x.right, x.left); else line.push(x.value); }
  const tree = new Array(line.length + 1).fill(0);
  let wrong = 0;
  line.forEach((v, i) => {
    let less = 0;
    for (let p = v; p; p &= p - 1) less += tree[p];
    wrong += i - less;
    for (let p = v; p < tree.length; p += p & -p) tree[p]++;
  });
  return wrong;
}
`,
    },
    {
      name: 'Hangs the smallest figure on the left',
      js: `
function fewestWrongPairs(root) {
  const nodes = [root], least = new Map(), line = [], open = [root];
  for (const x of nodes) if (x.left) nodes.push(x.left, x.right);
  for (const x of [...nodes].reverse()) least.set(x, x.left ? Math.min(least.get(x.left), least.get(x.right)) : x.value);
  while (open.length) {
    const x = open.pop();
    if (!x.left) line.push(x.value);
    else if (least.get(x.left) < least.get(x.right)) open.push(x.right, x.left);
    else open.push(x.left, x.right);
  }
  const tree = new Array(line.length + 1).fill(0);
  let wrong = 0;
  line.forEach((v, i) => {
    let less = 0;
    for (let p = v; p; p &= p - 1) less += tree[p];
    wrong += i - less;
    for (let p = v; p < tree.length; p += p & -p) tree[p]++;
  });
  return wrong;
}
`,
    },
    {
      name: 'Compares the averages of both sides',
      js: `
function fewestWrongPairs(root) {
  const nodes = [root], sum = new Map(), many = new Map(), line = [], open = [root];
  for (const x of nodes) if (x.left) nodes.push(x.left, x.right);
  for (const x of [...nodes].reverse()) {
    sum.set(x, x.left ? sum.get(x.left) + sum.get(x.right) : x.value);
    many.set(x, x.left ? many.get(x.left) + many.get(x.right) : 1);
  }
  const average = (x) => sum.get(x) / many.get(x);
  while (open.length) {
    const x = open.pop();
    if (!x.left) line.push(x.value);
    else if (average(x.left) <= average(x.right)) open.push(x.right, x.left);
    else open.push(x.left, x.right);
  }
  const tree = new Array(line.length + 1).fill(0);
  let wrong = 0;
  line.forEach((v, i) => {
    let less = 0;
    for (let p = v; p; p &= p - 1) less += tree[p];
    wrong += i - less;
    for (let p = v; p < tree.length; p += p & -p) tree[p]++;
  });
  return wrong;
}
`,
    },
    {
      name: 'Turns all rods or none',
      js: `
function fewestWrongPairs(root) {
  const line = [], open = [root];
  while (open.length) { const x = open.pop(); if (x.left) open.push(x.right, x.left); else line.push(x.value); }
  const tree = new Array(line.length + 1).fill(0);
  let wrong = 0;
  line.forEach((v, i) => {
    let less = 0;
    for (let p = v; p; p &= p - 1) less += tree[p];
    wrong += i - less;
    for (let p = v; p < tree.length; p += p & -p) tree[p]++;
  });
  return Math.min(wrong, line.length * (line.length - 1) / 2 - wrong);
}
`,
    },
    {
      name: 'Never empties the counter',
      js: `
function fewestWrongPairs(root) {
  const nodes = [root], up = [-1];
  for (let i = 0; i < nodes.length; i++) if (nodes[i].left) { nodes.push(nodes[i].left, nodes[i].right); up.push(i, i); }
  const many = nodes.map((x) => (x.left ? 0 : 1)), at = [0], line = [];
  for (let i = nodes.length - 1; i > 0; i--) many[up[i]] += many[i];
  for (let i = 1; i < nodes.length; i++) at[i] = at[up[i]] + (i % 2 ? 0 : many[i - 1]);
  nodes.forEach((x, i) => { if (!x.left) line[at[i]] = x.value; });
  const tree = new Array(line.length + 1).fill(0);
  let total = 0, seen = 0;
  for (let i = nodes.length - 2; i > 0; i -= 2) {
    const [few, most] = many[i] <= many[i + 1] ? [i, i + 1] : [i + 1, i];
    if (many[most] > 2000) return total;
    for (let k = at[most]; k < at[most] + many[most]; k++) { seen++; for (let p = line[k]; p < tree.length; p += p & -p) tree[p]++; }
    let less = 0;
    for (let k = at[few]; k < at[few] + many[few]; k++) for (let p = line[k]; p; p &= p - 1) less += tree[p];
    total += Math.min(less, Math.max(0, seen * many[few] - less));
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Deciding by the smallest figure', text: 'The side with the smallest figure looks as if it belonged on the left. But all others of that side come along. Only the number of wrong pairs across the rod tells you what is better.', wrong: 'Hangs the smallest figure on the left', shows: { root: [0, 0, 0, 0, 6, 4, 0, 5, 1, null, null, null, null, 2, 3] } },
    { title: 'Turning everything or nothing', text: 'Mirroring the whole mobile exchanges right and wrong pairs at every rod at once. Each rod can be turned by itself, so count and decide for each one.', wrong: 'Turns all rods or none', shows: { root: [0, 0, 0, 1, 2, 4, 3] } },
    { title: 'Letting the larger side ask', text: 'The result is the same, but on a long line thousands of figures ask at each rod instead of one. The bound of 15 questions for each figure holds only if the smaller branch asks.' },
    { title: 'Using one counter without clearing it', text: 'If you count rod by rod with one Fenwick tree, the figures of the last rod must come out again before the next one. Ranges on a line, as above, need no clearing.', wrong: 'Never empties the counter', shows: { root: [0, 0, 0, 2, 1, 4, 3] } },
  ],
  questions: [
    { q: 'Why does a figure ask so rarely?', a: 'It asks where its branch has at most as many figures as the other end. Above that rod its branch is at least twice as large. Starting with one figure, you can double only 15 times before you pass 50,000.' },
    { q: 'Could you also say which rods to turn?', a: 'Yes. Remember for each rod whether the left or the right end asked. From that you know which of the two counts belongs to the order as it hangs, and you turn the rod if the other count is smaller.' },
    { q: 'What if two figures may have the same size?', a: 'Equal figures are never in the wrong order. Then `all − less` is no longer the count after a turn, because pairs of equal size belong to neither. Count the smaller and the larger ones separately.' },
    { q: 'Is there a way without the line of ranges?', a: 'Yes. Keep a search tree of numbers for each branch and melt two of them at each rod, counting while you melt. All melting together takes O(n log n) steps, but the code is harder to get right.' },
    { q: 'Why is merging not enough here?', a: 'Merging sort is quick because both halves are about equal. Here the tree sets the sizes. On a long line one pile has a single figure and the other all the rest, and the rest is copied again at every rod.' },
  ],
  related: ['smaller-in-three-ways', 'pairs-of-leaves-close-to-each-other', 'build-a-fenwick-tree'],
}
