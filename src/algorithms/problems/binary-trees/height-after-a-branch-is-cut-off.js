const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const levels = (n) => (n === 1 ? '1 level' : `${n} levels`)
// The vine read once: children, level and the order of the first visits, with the end of each branch in it.
function vine(cells) {
  const kids = cells.map(() => [null, null]), level = [], order = [], place = [], end = []
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  const walk = (i, d) => { if (i === null) return; level[i] = d; place[i] = order.length; order.push(i); walk(kids[i][0], d + 1); walk(kids[i][1], d + 1); end[i] = order.length }
  walk(0, 1)
  const notes = Object.fromEntries(order.map((i) => [i, level[i]])), row = order.map((i) => level[i])
  return { kids, level, order, place, end, row, notes, of: (number) => cells.indexOf(number), branch: (i) => order.slice(place[i], end[i]) }
}
// A tree in the usual list, its joints numbered from 1 to n by chance. pick(k) says which sides of joint k get something.
function numbered(r, n, pick) {
  const numbers = r.shuffle(range(1, n + 1)), cells = [numbers[0]]
  let made = 1
  for (let k = 0; made < n; k++) for (const side of pick(k)) cells.push(side && made < n ? numbers[made++] : null)
  while (cells.at(-1) === null) cells.pop()
  return cells
}

export default {
  rank: 12008,
  title: 'Height after a branch is cut off',
  also: ['height of a binary tree after subtree removal queries', 'tree depth without a subtree', 'delete a subtree and ask for the height'],
  level: 'hard',
  sections: ['tree-techniques'],
  parts: { 'binary-trees': 'depth-and-balance' },
  tags: ['tree', 'depth-first search', 'prefix sums', 'breadth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'For many single cuts, each on the whole tree again, say how many levels of a binary tree are left.',

  task: [
    'A vine hangs from a roof. At each of its n joints at most two shoots grow on downwards, one on the left and one on the right. The joints carry the numbers 1 to n in no special order.',
    'The gardener thinks about a cut. If joint `x` is cut off, it falls down together with everything that hangs below it. Only one cut will be made, so for each number in `cuts` start from the whole vine again.',
    'You get the `root`, the joint at the roof, and the list `cuts`. Return for every cut how many levels of joints would still hang there. Cutting off the joint at the roof leaves 0. In the samples the vine is listed one level after the other, with `null` where a shoot is missing.',
  ],
  call: {
    name: 'levelsLeft',
    takes: {
      root: { type: 'tree', label: 'Joints, level by level', min: 1, max: 100000, least: 1, upTo: 100000, most: 10 },
      cuts: { type: 'int[]', label: 'Joints to cut off', min: 1, max: 100000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ root, cuts }) {
      const numbers = root.filter((v) => v !== null), there = new Set(numbers)
      if (there.size < numbers.length || numbers.some((v) => v > numbers.length)) return 'The joints need the numbers 1 to n, each of them once.'
      const odd = cuts.find((x) => !there.has(x))
      return odd === undefined ? undefined : `There is no joint ${odd} to cut off.`
    },
  },
  examples: [
    { in: { root: [5, 2, 8, 1, 4, null, 9, null, null, 3, null, null, 7, null, 6], cuts: [4, 8, 6, 5] }, out: [4, 5, 4, 0], why: 'With 4 also 3 and 6 fall down. The lowest joint is then the 7, on level 4. Without 8 the 6 still hangs on level 5. Without 6 the levels 1 to 4 are left, and without 5 nothing is.' },
    { in: { root: [2, 3, 1, null, 4], cuts: [3, 3, 4] }, out: [2, 2, 2], why: 'Each cut begins with the whole vine, so the same cut gives the same answer twice. Without 3 the joint 1 still hangs on level 2.' },
    { in: { root: [3, null, 1, 2], cuts: [2, 1] }, out: [2, 1], why: 'The vine is a single line. A cut leaves what is above it.' },
  ],
  limits: [
    { is: '1 to 100,000 joints', so: 'They can hang in a single line, 100,000 levels long. A recursion cannot go that deep.' },
    { is: '1 to 100,000 cuts', so: 'Going through the whole vine for each cut takes up to 10 billion steps.' },
  ],
  hints: [
    'What is left after a cut is not one branch but everything around it. In which order would you have to write down the joints, so that a branch that falls is one piece of the list?',
    'Go down on the left first and note the level of each joint when you come to it. Where do all joints below `x` stand in this list, compared with `x` itself?',
    'After a cut a front part and a back part of the list are left. You want the largest level in each of them, and for all cuts these parts begin at the start or stop at the end.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the vine, below: level' }, cuts: { type: 'row', label: 'cuts', index: false }, answer: { type: 'row', label: 'levels left', index: false } },
    *steps({ root: cells, cuts }) {
      const v = vine(cells), out = [4, 5, 4, 0], at = (...numbers) => numbers.map(v.of)
      const draw = (say, tone, k, done = k + 1) => ({ say, tree: { cells, tone, notes: v.notes }, cuts: { cells: cuts, tone: k < 0 ? {} : { now: [k] } }, answer: { cells: out.map((x, i) => (i < done ? x : '')), tone: k < 0 ? {} : { good: [k] } } })
      yield draw('A vine with nine joints on five levels. Four cuts are to be thought through.', {}, -1)
      yield draw('Cutting off 4 takes 3 and 6 down as well. The lowest joint is now 7, on level 4.', { bad: at(4, 3, 6), good: at(7) }, 0)
      yield draw('The next cut begins with the whole vine: 4, 3 and 6 are back. Without 8, 9 and 7 the 6 hangs on level 5.', { bad: at(8, 9, 7), good: at(6) }, 1)
      yield draw('6 alone was on level 5. Without it 3 and 7 are the lowest, both on level 4.', { bad: at(6), good: at(3, 7) }, 2)
      yield draw('Cutting off 5 at the roof takes everything. No level is left.', { bad: v.order }, 3)
    },
  },
  hidden: [
    { name: 'A single joint', in: { root: [1], cuts: [1] }, breaks: 'Code that takes for granted that something is left. Here the only joint falls, and 0 levels remain.' },
    { name: 'Two shoots of the same length', in: { root: [3, 1, 4, 2, null, null, 5], cuts: [1, 4, 2] }, breaks: 'Looking for a second best level that is smaller than the best. Both shoots end on level 3, so each of them can replace the other.', catches: ['Skips a second shoot that is just as long'] },
    { name: 'The long shoot hangs elsewhere', in: { root: [1, 2, 3, 4, 5, null, 6, null, null, null, null, 7], cuts: [4, 2] }, breaks: 'Comparing only with the shoot beside the cut. Beside 4 hangs 5 on level 3, but 7 hangs on level 4 in another part.', catches: ['Looks only at the shoot beside the cut'] },
    { name: 'The same cut twice, then another', in: { root: [6, 5, 4, 3, null, null, 2, 1], cuts: [5, 5, 4] }, breaks: 'Really cutting. The third question again has the whole vine, with 5, 3 and 1 in it.', catches: ['Does not hang the branch up again'] },
    { name: 'Lowest joint on the right', in: { root: [1, 2, 3, null, null, null, 4, 5], cuts: [2, 5] }, breaks: 'Looking only at joints that were visited before the cut. Behind 2 come 3, 4 and 5, and the last one hangs on level 4.', catches: ['Looks only at what came before the branch'] },
    { name: 'On the longest way, but not alone', in: { root: [7, 6, 5, 4, 3, null, null, null, 2, 1], cuts: [4, 3, 6] }, breaks: 'Believing that a cut on a longest way leaves only the levels above it. Joint 2 on the one side and 1 on the other both hang on level 4.', catches: ['Believes that nothing else hangs so low', 'Skips a second shoot that is just as long'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through the vine again for each of 100,000 cuts.', catches: ['walk-each-time', 'Looks only at the shoot beside the cut'] },
    { name: 'Largest size, a single line', size: 100000, make: (r, n) => ({ root: numbered(r, n, (k) => [k % 5 < 2, k % 5 > 1]), cuts: r.shuffle(range(1, n + 1)) }), want({ root, cuts }) { const above = []; root.filter((v) => v !== null).forEach((v, i) => { above[v] = i }); return cuts.map((x) => above[x]) }, breaks: 'A recursion from joint to joint: 100,000 open calls do not fit on the stack. What is left is always just the part above the cut.', catches: ['walk-each-time'] },
    { name: 'Largest size, two long shoots', size: 100000, make: (r, n) => ({ root: numbered(r, n, (k) => (k ? [k % 2 === 1, k % 2 === 0] : [true, true])), cuts: r.shuffle(range(1, n + 1)) }), want({ root, cuts }) { const list = root.filter((v) => v !== null), n = list.length, at = []; list.forEach((v, i) => { at[v] = i }); const [one, two] = [1 + (n >> 1), 1 + ((n - 1) >> 1)]; return cuts.map((x) => (at[x] === 0 ? 0 : at[x] % 2 ? Math.max(two, (at[x] + 1) >> 1) : one)) }, breaks: 'Climbing up from every cut to compare with what hangs beside. That is up to 50,000 joints for each of 100,000 cuts.', catches: ['walk-each-time', 'Believes that nothing else hangs so low'] },
  ],
  random(r, n = r.int(1, 10)) {
    if (n <= 10) { let k = 0; const numbers = r.shuffle(range(1, n + 1)); return { root: r.tree(n).map((v) => (v === null ? null : numbers[k++])), cuts: r.list(r.int(1, 5), () => r.int(1, n)) } }
    let made = 1
    return { root: numbered(r, n, (k) => { const pair = [r.chance(0.55), r.chance(0.55)]; if (made === k + 1 && !pair[0] && !pair[1]) pair[0] = true; made += pair[0] + pair[1]; return pair }), cuts: r.shuffle(range(1, n + 1)) }
  },
  worst: (n) => ({ root: range(1, n + 1), cuts: range(1, n + 1).reverse() }),

  approaches: [
    {
      id: 'walk-each-time',
      name: 'Go through what is left for each cut',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'For each of the q cuts every joint that still hangs is visited. With 100,000 joints and as many cuts that can be 10 billion visits.',
      idea: [
        'Do what the question says. Walk from the roof down through the vine and count along on which level you are, but never step onto the joint that is cut off. Then nothing below it is reached either.',
        'The largest level you get to is the answer for this cut. Nothing was really removed, so the next cut finds the whole vine.',
      ],
      right: 'A joint still hangs if the way from the roof to it does not lead over the cut one. Those are exactly the joints that this walk reaches. Each level down to the lowest joint is there as well, because a joint hangs on all those above it. So the largest level is also the number of levels.',
      use: 'For a few cuts, or to check a faster way.',
      views: { tree: { type: 'tree', label: 'the vine, below: level' }, answer: { type: 'row', label: 'levels left', index: false } },
      *steps({ root: cells, cuts }) {
        const v = vine(cells), out = cuts.map(() => '')
        yield { at: 'begin', say: `The vine has ${levels(Math.max(...v.row))}. Each cut gets a walk of its own.`, vars: {}, tree: { cells, notes: v.notes }, answer: { cells: out } }
        for (const [k, x] of cuts.entries()) {
          const i = v.of(x), fallen = v.branch(i), left = v.order.filter((j) => !fallen.includes(j)), most = Math.max(0, ...left.map((j) => v.level[j])), low = left.filter((j) => v.level[j] === most)
          yield { at: left.length ? ['walk', 'skip'] : 'skip', say: left.length ? `Cut off ${x}: the walk does not step onto it${fallen.length > 1 ? `, so it never gets to ${and(fallen.slice(1).map((j) => cells[j]))} either` : ''}. It visits the other ${left.length}.` : `Cut off ${x}, the joint at the roof. The walk ends before it has begun.`, vars: { cut: x }, tree: { cells, tone: { bad: fallen, now: left }, notes: v.notes }, answer: { cells: out, tone: { now: [k] } } }
          out[k] = most
          yield { at: 'note', say: left.length ? `The lowest level reached is ${most}, at ${and(low.map((j) => cells[j]))}.` : 'Nothing was visited, so 0 levels are left.', vars: { cut: x, lowest: most }, tree: { cells, tone: { gone: fallen, good: low }, notes: v.notes }, answer: { cells: out, tone: { good: [k] } } }
        }
        return out
      },
      code: {
        python: `
def levels_left(root, cuts):
    answer = []                                       #@ begin
    for cut in cuts:
        lowest = 0
        waiting = [(root, 1)]                         #@ walk
        while waiting:                                #@ walk
            joint, level = waiting.pop()              #@ walk
            if joint is None or joint.value == cut:   #@ skip
                continue                              #@ skip
            lowest = max(lowest, level)
            waiting.append((joint.left, level + 1))
            waiting.append((joint.right, level + 1))
        answer.append(lowest)                         #@ note
    return answer
`,
        js: `
function levelsLeft(root, cuts) {
  const answer = [];                                  //@ begin
  for (const cut of cuts) {
    let lowest = 0;
    const waiting = [[root, 1]];                      //@ walk
    while (waiting.length > 0) {                      //@ walk
      const [joint, level] = waiting.pop();           //@ walk
      if (!joint || joint.value === cut) continue;    //@ skip
      lowest = Math.max(lowest, level);
      waiting.push([joint.left, level + 1]);
      waiting.push([joint.right, level + 1]);
    }
    answer.push(lowest);                              //@ note
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] levelsLeft(TreeNode root, int[] cuts) {
    int[] answer = new int[cuts.length];                      //@ begin
    for (int k = 0; k < cuts.length; k++) {
      int lowest = 0;
      Deque<TreeNode> waiting = new ArrayDeque<>();
      Deque<Integer> levels = new ArrayDeque<>();
      if (root.value != cuts[k]) {                            //@ skip
        waiting.push(root);                                   //@ walk
        levels.push(1);
      }
      while (!waiting.isEmpty()) {                            //@ walk
        TreeNode joint = waiting.pop();                       //@ walk
        int level = levels.pop();
        lowest = Math.max(lowest, level);
        for (TreeNode below : new TreeNode[] {joint.left, joint.right}) {
          if (below == null || below.value == cuts[k]) continue;    //@ skip
          waiting.push(below);
          levels.push(level + 1);
        }
      }
      answer[k] = lowest;                                     //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> levelsLeft(TreeNode* root, const vector<int>& cuts) {
  vector<int> answer;                                         //@ begin
  for (int cut : cuts) {
    int lowest = 0;
    vector<pair<TreeNode*, int>> waiting = {{root, 1}};       //@ walk
    while (!waiting.empty()) {                                //@ walk
      auto [joint, level] = waiting.back();                   //@ walk
      waiting.pop_back();
      if (!joint || joint->value == cut) continue;            //@ skip
      lowest = max(lowest, level);
      waiting.push_back({joint->left, level + 1});
      waiting.push_back({joint->right, level + 1});
    }
    answer.push_back(lowest);                                 //@ note
  }
  return answer;
}
`,
      },
    },
    {
      id: 'two-deepest-per-level',
      name: 'Know the two deepest branches of each level',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'One pass from the top down for the levels, one from the bottom up for the depths, and then each cut is a single comparison.',
      idea: [
        'Cut off a joint on level 3. Then all other joints of level 3 keep their branches. So the lowest joint left hangs below the deepest of those other branches. If there is no other joint on level 3, the levels 1 and 2 are left.',
        'For every joint work out how deep its branch reaches. For every level keep only the two deepest reaches: the best one, and the second one in case the best is the one that falls.',
        'Both can be equal. Then a second joint is there that reaches just as deep, and nothing changes by the cut.',
      ],
      right: 'The cut joint `x` hangs on some level d. Everything deeper than d hangs below exactly one joint of level d, so after the cut the joints below the others are left, untouched. What ends above level d cannot be lower than level d − 1, and the joint above `x` hangs there in any case. So the best reach among the others, or d − 1 without others, is the answer.',
      use: 'When no order of the joints is needed, or when a joint can have any number of shoots.',
      views: { tree: { type: 'tree', label: 'the vine, below: how deep the branch reaches' }, top: { type: 'grid', label: 'deepest branches of each level' }, answer: { type: 'row', label: 'levels left', index: false } },
      *steps({ root: cells, cuts }) {
        const v = vine(cells), reach = [], out = cuts.map(() => '')
        for (const i of [...v.order].reverse()) reach[i] = Math.max(v.level[i], ...v.kids[i].filter((k) => k !== null).map((k) => reach[k]))
        const high = Math.max(...v.row), best = range(0, high).map((d) => d), second = range(0, high).map((d) => d), notes = {}
        const grid = (tone = {}) => ({ rows: [best, second], left: ['best', 'second'], top: range(1, high + 1).map((d) => `${d}`), tone })
        yield { at: 'level', say: `Note the level of every joint first. The vine has ${levels(high)}.`, vars: {}, tree: { cells, notes: v.notes }, top: grid(), answer: { cells: out } }
        for (let d = high; d >= 1; d--) {
          const here = v.order.filter((i) => v.level[i] === d)
          for (const i of here) notes[i] = reach[i]
          const order = here.map((i) => reach[i]).sort((a, b) => b - a)
          best[d - 1] = order[0]
          second[d - 1] = order[1] ?? d - 1
          const aside = [...here].reverse().some((i, k, row) => k && reach[i] <= Math.max(...row.slice(0, k).map((j) => reach[j])) && reach[i] > (row.slice(0, k).map((j) => reach[j]).sort((a, b) => b - a)[1] ?? d - 1))
          yield { at: ['reach', 'top', ...(aside ? ['next'] : [])], say: `Level ${d}: ${here.length > 4 ? `${here.length} branches, the deepest reaches ${order[0]}` : here.map((i) => `${cells[i]} reaches ${reach[i]}`).join(', ')}. ${here.length > 1 ? `Keep ${order[0]} and ${order[1]}.` : `Without it only ${d === 1 ? 'nothing is' : d === 2 ? 'level 1 is' : `the levels 1 to ${d - 1} are`} left, so the second is ${d - 1}.`}`.replace('only nothing', 'nothing'), vars: {}, tree: { cells, tone: { now: here }, notes: { ...notes } }, top: grid({ now: [[0, d - 1], [1, d - 1]] }) }
        }
        for (const [k, x] of cuts.entries()) {
          const i = v.of(x), d = v.level[i], top = reach[i] === best[d - 1]
          out[k] = top ? second[d - 1] : best[d - 1]
          yield { at: 'cut', say: `Cut off ${x} on level ${d}. Its branch reaches ${reach[i]}. ${top ? `That is the best, so the second counts: ${out[k]}.` : `The best of this level, ${best[d - 1]}, belongs to another joint and stays.`}`, vars: { cut: x }, tree: { cells, tone: { bad: v.branch(i), good: v.order.filter((j) => j !== i && v.level[j] === d) }, notes: { ...notes } }, top: grid({ good: [[top ? 1 : 0, d - 1]] }), answer: { cells: out, tone: { good: [k] } } }
        }
        return out
      },
      code: {
        python: `
def levels_left(root, cuts):
    joints = [root]
    for joint in joints:
        joints += [below for below in (joint.left, joint.right) if below]
    n = len(joints)
    level, reach = [0] * (n + 1), [0] * (n + 1)
    best, second = list(range(-1, n)), list(range(-1, n))
    level[root.value] = 1                                     #@ level
    for joint in joints:
        for below in (joint.left, joint.right):
            if below:
                level[below.value] = level[joint.value] + 1   #@ level
    for joint in reversed(joints):
        deep = level[joint.value]
        reach[joint.value] = deep                             #@ reach
        for below in (joint.left, joint.right):
            if below:
                reach[joint.value] = max(reach[joint.value], reach[below.value])
        if reach[joint.value] > best[deep]:
            second[deep] = best[deep]                         #@ top
            best[deep] = reach[joint.value]                   #@ top
        elif reach[joint.value] > second[deep]:
            second[deep] = reach[joint.value]                 #@ next
    answer = []
    for cut in cuts:
        deep = level[cut]
        answer.append(second[deep] if reach[cut] == best[deep] else best[deep])  #@ cut
    return answer
`,
        js: `
function levelsLeft(root, cuts) {
  const joints = [root];
  for (const joint of joints) {
    if (joint.left) joints.push(joint.left);
    if (joint.right) joints.push(joint.right);
  }
  const n = joints.length;
  const level = new Array(n + 1).fill(0), reach = new Array(n + 1).fill(0);
  const best = level.map((_, deep) => deep - 1), second = [...best];
  level[root.value] = 1;                                                   //@ level
  for (const joint of joints) {
    if (joint.left) level[joint.left.value] = level[joint.value] + 1;      //@ level
    if (joint.right) level[joint.right.value] = level[joint.value] + 1;    //@ level
  }
  for (let i = n - 1; i >= 0; i--) {
    const { value, left, right } = joints[i], deep = level[value];
    reach[value] = deep;                                                   //@ reach
    if (left) reach[value] = Math.max(reach[value], reach[left.value]);    //@ reach
    if (right) reach[value] = Math.max(reach[value], reach[right.value]);  //@ reach
    if (reach[value] > best[deep]) {
      second[deep] = best[deep];                                           //@ top
      best[deep] = reach[value];                                           //@ top
    } else if (reach[value] > second[deep]) {
      second[deep] = reach[value];                                         //@ next
    }
  }
  return cuts.map((cut) => {
    const deep = level[cut];
    return reach[cut] === best[deep] ? second[deep] : best[deep];          //@ cut
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] levelsLeft(TreeNode root, int[] cuts) {
    List<TreeNode> joints = new ArrayList<>();
    joints.add(root);
    for (int i = 0; i < joints.size(); i++) {
      TreeNode joint = joints.get(i);
      if (joint.left != null) joints.add(joint.left);
      if (joint.right != null) joints.add(joint.right);
    }
    int n = joints.size();
    int[] level = new int[n + 1], reach = new int[n + 1];
    int[] best = new int[n + 1], second = new int[n + 1];
    for (int deep = 0; deep <= n; deep++) best[deep] = second[deep] = deep - 1;
    level[root.value] = 1;                                                       //@ level
    for (TreeNode joint : joints) {
      if (joint.left != null) level[joint.left.value] = level[joint.value] + 1;  //@ level
      if (joint.right != null) level[joint.right.value] = level[joint.value] + 1;    //@ level
    }
    for (int i = n - 1; i >= 0; i--) {
      TreeNode joint = joints.get(i);
      int deep = level[joint.value], far = deep;                                 //@ reach
      if (joint.left != null) far = Math.max(far, reach[joint.left.value]);      //@ reach
      if (joint.right != null) far = Math.max(far, reach[joint.right.value]);    //@ reach
      reach[joint.value] = far;                                                  //@ reach
      if (far > best[deep]) {
        second[deep] = best[deep];                                               //@ top
        best[deep] = far;                                                        //@ top
      } else if (far > second[deep]) {
        second[deep] = far;                                                      //@ next
      }
    }
    int[] answer = new int[cuts.length];
    for (int k = 0; k < cuts.length; k++) {
      int deep = level[cuts[k]];
      answer[k] = reach[cuts[k]] == best[deep] ? second[deep] : best[deep];      //@ cut
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> levelsLeft(TreeNode* root, const vector<int>& cuts) {
  vector<TreeNode*> joints = {root};
  for (size_t i = 0; i < joints.size(); i++) {
    TreeNode* joint = joints[i];
    if (joint->left) joints.push_back(joint->left);
    if (joint->right) joints.push_back(joint->right);
  }
  const int n = joints.size();
  vector<int> level(n + 1), reach(n + 1), best(n + 1), second(n + 1), answer;
  for (int deep = 0; deep <= n; deep++) best[deep] = second[deep] = deep - 1;
  level[root->value] = 1;                                                  //@ level
  for (TreeNode* joint : joints) {
    if (joint->left) level[joint->left->value] = level[joint->value] + 1;  //@ level
    if (joint->right) level[joint->right->value] = level[joint->value] + 1;    //@ level
  }
  for (int i = n - 1; i >= 0; i--) {
    TreeNode* joint = joints[i];
    int deep = level[joint->value], far = deep;                            //@ reach
    if (joint->left) far = max(far, reach[joint->left->value]);            //@ reach
    if (joint->right) far = max(far, reach[joint->right->value]);          //@ reach
    reach[joint->value] = far;                                             //@ reach
    if (far > best[deep]) {
      second[deep] = best[deep];                                           //@ top
      best[deep] = far;                                                    //@ top
    } else if (far > second[deep]) {
      second[deep] = far;                                                  //@ next
    }
  }
  for (int cut : cuts) {
    int deep = level[cut];
    answer.push_back(reach[cut] == best[deep] ? second[deep] : best[deep]);    //@ cut
  }
  return answer;
}
`,
      },
    },
    {
      id: 'row-of-first-visits',
      name: 'Lay the vine out as a row of first visits',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'One walk writes the row, two passes over it prepare the largest levels. Each cut then looks at two prepared numbers.',
      idea: [
        'Walk down the vine, left before right, and write down the level of every joint at the moment you come to it. Between coming to `x` and being through with it you visit exactly the joints below `x`, and nothing else.',
        'So in this row a branch is one piece without gaps. Cutting it off takes this piece out, and what is left is the beginning of the row and its ending. The larger of the two highest entries is the answer.',
        'For all beginnings the largest entry can be worked out in one pass from the left, for all endings in one pass from the right. And the piece of `x` ends where the first level comes that is not deeper than the one of `x`.',
      ],
      right: 'Every joint stands in the row once, with its level. Those that fall are the piece of `x`, all others lie before or behind it, so nothing is missing and nothing is counted that falls. The largest level left is the number of levels left, since each joint has one on every level above it.',
      use: 'When more than the height is asked for a branch or for the rest of a tree: sums, smallest values, counts. They all become questions about pieces of a row.',
      views: { tree: { type: 'tree', label: 'the vine, below: level' }, order: { type: 'row', label: 'joints in the order of the first visit' }, row: { type: 'row', label: 'their levels', bars: true, index: false }, answer: { type: 'row', label: 'levels left', index: false } },
      *steps({ root: cells, cuts }) {
        const v = vine(cells), n = v.order.length, out = cuts.map(() => ''), names = v.order.map((i) => cells[i])
        const part = (upTo) => ({ order: { cells: names.map((x, i) => (i < upTo ? x : '')) }, row: { cells: v.row.map((x, i) => (i < upTo ? x : null)) } })
        let upTo = 0
        yield { at: 'begin', say: 'Walk down from the roof, the left shoot before the right one, and write every joint into a row.', vars: {}, tree: { cells, notes: v.notes }, ...part(0), answer: { cells: out } }
        while (upTo < n) {
          const from = upTo
          do upTo++; while (upTo < n && v.row[upTo] === v.row[upTo - 1] + 1)
          const run = v.order.slice(from, upTo), now = range(from, upTo), a = part(upTo)
          yield { at: 'visit', say: `${from ? `Back up, then ${run.length > 1 ? 'down over' : 'to'}` : run.length > 1 ? 'Down over' : 'Only'} ${and(run.map((i) => cells[i]))}: ${run.length > 1 ? `levels ${and(run.map((i) => v.level[i]))}` : `level ${v.level[run[0]]}`}.`, vars: {}, tree: { cells, tone: { kept: v.order.slice(0, from), now: run }, notes: v.notes }, order: { ...a.order, tone: { now } }, row: { ...a.row, tone: { now } } }
        }
        const full = part(n)
        yield { at: ['before', 'after', 'ends'], say: 'For each place note the largest level before it and the largest from it on. Two passes do that, one from each side.', vars: {}, tree: { cells, tone: {}, notes: v.notes }, ...full }
        for (const [k, x] of cuts.entries()) {
          const i = v.of(x), a = v.place[i], b = v.end[i], front = Math.max(0, ...v.row.slice(0, a)), back = Math.max(0, ...v.row.slice(b)), fallen = range(a, b)
          out[k] = Math.max(front, back)
          const good = range(0, n).filter((p) => (p < a && v.row[p] === front && front === out[k]) || (p >= b && v.row[p] === back && back === out[k]))
          const span = { ...(a ? { before: [0, a - 1, 'kept'] } : {}), ...(b < n ? { after: [b, n - 1, 'pair'] } : {}) }
          yield { at: 'cut', say: a === 0 ? `${x} hangs at the roof, its piece is the whole row. Nothing is left: 0.` : `Cut off ${x}: ${b - a === 1 ? `only place ${a}, counted from 0, falls` : `places ${a} to ${b - 1}, counted from 0, fall in one piece`}. Before it the largest is ${front}, ${b < n ? `behind it ${back}, so ${out[k]} is left` : `and nothing comes behind it, so ${front} is left`}.`, vars: { cut: x, before: front, after: back }, tree: { cells, tone: { bad: v.branch(i), good: good.map((p) => v.order[p]) }, notes: v.notes }, order: { cells: names, tone: { bad: fallen, good }, span }, row: { cells: v.row, tone: { bad: fallen, good } }, answer: { cells: out, tone: { good: [k] } } }
        }
        return out
      },
      code: {
        python: `
def levels_left(root, cuts):
    order, row = [], []
    waiting = [(root, 1)]                            #@ begin
    while waiting:
        joint, level = waiting.pop()
        order.append(joint.value)                    #@ visit
        row.append(level)                            #@ visit
        if joint.right:
            waiting.append((joint.right, level + 1))
        if joint.left:
            waiting.append((joint.left, level + 1))
    n = len(row)
    place, end = [0] * (n + 1), [0] * n
    before, after = [0] * (n + 1), [0] * (n + 1)
    for i in range(n):
        place[order[i]] = i
        before[i + 1] = max(before[i], row[i])       #@ before
    for i in range(n - 1, -1, -1):
        after[i] = max(after[i + 1], row[i])         #@ after
        end[i] = i + 1                               #@ ends
        while end[i] < n and row[end[i]] > row[i]:   #@ ends
            end[i] = end[end[i]]
    answer = []
    for cut in cuts:
        i = place[cut]                                   #@ cut
        answer.append(max(before[i], after[end[i]]))     #@ cut
    return answer
`,
        js: `
function levelsLeft(root, cuts) {
  const order = [], row = [];
  const waiting = [[root, 1]];                                //@ begin
  while (waiting.length > 0) {
    const [joint, level] = waiting.pop();
    order.push(joint.value);                                  //@ visit
    row.push(level);                                          //@ visit
    if (joint.right) waiting.push([joint.right, level + 1]);
    if (joint.left) waiting.push([joint.left, level + 1]);
  }
  const n = row.length, place = new Array(n + 1).fill(0), end = new Array(n).fill(0);
  const before = new Array(n + 1).fill(0), after = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    place[order[i]] = i;
    before[i + 1] = Math.max(before[i], row[i]);              //@ before
  }
  for (let i = n - 1; i >= 0; i--) {
    after[i] = Math.max(after[i + 1], row[i]);                //@ after
    end[i] = i + 1;                                           //@ ends
    while (end[i] < n && row[end[i]] > row[i]) {              //@ ends
      end[i] = end[end[i]];
    }
  }
  return cuts.map((cut) => {
    const i = place[cut];                                     //@ cut
    return Math.max(before[i], after[end[i]]);                //@ cut
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] levelsLeft(TreeNode root, int[] cuts) {
    List<Integer> order = new ArrayList<>(), row = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    Deque<Integer> levels = new ArrayDeque<>();
    waiting.push(root);                                         //@ begin
    levels.push(1);                                             //@ begin
    while (!waiting.isEmpty()) {
      TreeNode joint = waiting.pop();
      int level = levels.pop();
      order.add(joint.value);                                   //@ visit
      row.add(level);                                           //@ visit
      for (TreeNode below : new TreeNode[] {joint.right, joint.left}) {
        if (below == null) continue;
        waiting.push(below);
        levels.push(level + 1);
      }
    }
    int n = row.size();
    int[] place = new int[n + 1], end = new int[n];
    int[] before = new int[n + 1], after = new int[n + 1];
    for (int i = 0; i < n; i++) {
      place[order.get(i)] = i;
      before[i + 1] = Math.max(before[i], row.get(i));          //@ before
    }
    for (int i = n - 1; i >= 0; i--) {
      after[i] = Math.max(after[i + 1], row.get(i));            //@ after
      end[i] = i + 1;                                           //@ ends
      while (end[i] < n && row.get(end[i]) > row.get(i)) {      //@ ends
        end[i] = end[end[i]];
      }
    }
    int[] answer = new int[cuts.length];
    for (int k = 0; k < cuts.length; k++) {
      int i = place[cuts[k]];                                   //@ cut
      answer[k] = Math.max(before[i], after[end[i]]);           //@ cut
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> levelsLeft(TreeNode* root, const vector<int>& cuts) {
  vector<int> order, row, answer;
  vector<pair<TreeNode*, int>> waiting = {{root, 1}};           //@ begin
  while (!waiting.empty()) {
    auto [joint, level] = waiting.back();
    waiting.pop_back();
    order.push_back(joint->value);                              //@ visit
    row.push_back(level);                                       //@ visit
    if (joint->right) waiting.push_back({joint->right, level + 1});
    if (joint->left) waiting.push_back({joint->left, level + 1});
  }
  const int n = row.size();
  vector<int> place(n + 1), end(n), before(n + 1), after(n + 1);
  for (int i = 0; i < n; i++) {
    place[order[i]] = i;
    before[i + 1] = max(before[i], row[i]);                     //@ before
  }
  for (int i = n - 1; i >= 0; i--) {
    after[i] = max(after[i + 1], row[i]);                       //@ after
    end[i] = i + 1;                                             //@ ends
    while (end[i] < n && row[end[i]] > row[i]) {                //@ ends
      end[i] = end[end[i]];
    }
  }
  for (int cut : cuts) {
    int i = place[cut];                                         //@ cut
    answer.push_back(max(before[i], after[end[i]]));            //@ cut
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Believes that nothing else hangs so low',
      js: `
function levelsLeft(root, cuts) {
  const level = {}, above = {}, all = [root];
  level[root.value] = 1;
  for (const j of all) for (const b of [j.left, j.right]) if (b) { level[b.value] = level[j.value] + 1; above[b.value] = j.value; all.push(b); }
  const lowest = all[all.length - 1].value, way = new Set();
  for (let x = lowest; x; x = above[x]) way.add(x);
  return cuts.map((x) => (way.has(x) ? level[x] - 1 : level[lowest]));
}
`,
    },
    {
      name: 'Looks only at the shoot beside the cut',
      js: `
function levelsLeft(root, cuts) {
  const level = {}, reach = {}, beside = {}, all = [root];
  level[root.value] = 1;
  for (const j of all) for (const b of [j.left, j.right]) if (b) { level[b.value] = level[j.value] + 1; all.push(b); }
  for (const j of [...all].reverse()) {
    reach[j.value] = Math.max(level[j.value], j.left ? reach[j.left.value] : 0, j.right ? reach[j.right.value] : 0);
    if (j.left && j.right) { beside[j.left.value] = j.right.value; beside[j.right.value] = j.left.value; }
  }
  return cuts.map((x) => (beside[x] ? reach[beside[x]] : level[x] - 1));
}
`,
    },
    {
      name: 'Skips a second shoot that is just as long',
      js: `
function levelsLeft(root, cuts) {
  const level = {}, reach = {}, all = [root], best = {}, second = {};
  level[root.value] = 1;
  for (const j of all) for (const b of [j.left, j.right]) if (b) { level[b.value] = level[j.value] + 1; all.push(b); }
  for (const j of [...all].reverse()) {
    const d = level[j.value], far = Math.max(d, j.left ? reach[j.left.value] : 0, j.right ? reach[j.right.value] : 0);
    reach[j.value] = far;
    best[d] ??= d - 1;
    second[d] ??= d - 1;
    if (far > best[d]) { second[d] = best[d]; best[d] = far; }
    else if (far < best[d] && far > second[d]) second[d] = far;
  }
  return cuts.map((x) => (reach[x] === best[level[x]] ? second[level[x]] : best[level[x]]));
}
`,
    },
    {
      name: 'Does not hang the branch up again',
      js: `
function levelsLeft(root, cuts) {
  const gone = new Set();
  return cuts.map((cut) => {
    gone.add(cut);
    let lowest = 0;
    const waiting = [[root, 1]];
    while (waiting.length) {
      const [joint, level] = waiting.pop();
      if (!joint || gone.has(joint.value)) continue;
      lowest = Math.max(lowest, level);
      waiting.push([joint.left, level + 1], [joint.right, level + 1]);
    }
    return lowest;
  });
}
`,
    },
    {
      name: 'Looks only at what came before the branch',
      js: `
function levelsLeft(root, cuts) {
  const before = {}, waiting = [[root, 1]];
  let lowest = 0;
  while (waiting.length) {
    const [joint, level] = waiting.pop();
    before[joint.value] = lowest;
    lowest = Math.max(lowest, level);
    if (joint.right) waiting.push([joint.right, level + 1]);
    if (joint.left) waiting.push([joint.left, level + 1]);
  }
  return cuts.map((x) => before[x]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting other deep branches', text: 'If the cut lies on the longest way, the answer is not just the level above the cut. Another branch can hang just as low, or only one level higher, anywhere in the tree.', wrong: 'Believes that nothing else hangs so low', shows: { root: [7, 6, 5, 4, 3, null, null, null, 2, 1], cuts: [4, 3, 6] } },
    { title: 'Comparing with the brother only', text: 'The branch beside the cut hangs on the same joint, but the deepest one left can be a cousin on the other side of the tree. All joints of the level have to be compared.', wrong: 'Looks only at the shoot beside the cut', shows: { root: [1, 2, 3, 4, 5, null, 6, null, null, null, null, 7], cuts: [4, 2] } },
    { title: 'A second best that has to be smaller', text: 'If two branches of a level reach equally deep, the second best is as deep as the best. With a strict comparison it gets lost.', wrong: 'Skips a second shoot that is just as long', shows: { root: [3, 1, 4, 2, null, null, 5], cuts: [1, 4, 2] } },
    { title: 'Forgetting the ending of the row', text: 'A walk that only keeps the largest level so far knows what came before the branch. What is visited after it is left as well. Work from both sides, or walk a second time with right before left.', wrong: 'Looks only at what came before the branch', shows: { root: [1, 2, 3, null, null, null, 4, 5], cuts: [2, 5] } },
  ],
  questions: [
    { q: 'What is the row of first visits called?', a: 'Preorder, and with the start and the end of every branch it is often called an Euler tour. It turns a question about a branch into a question about a piece of a list, and for lists there are many tools.' },
    { q: 'Can the cuts really be made one after the other, without hanging anything up again?', a: 'Then the largest level of changing parts is needed. Put the levels into a segment tree, set the whole piece of a cut branch to 0, and read the maximum at the root. That is about 17 steps for each cut with 100,000 joints.' },
    { q: 'Does it also work for trees with any number of children?', a: 'Yes. A branch is still one piece in the order of the first visits. In the way by levels nothing changes either, since it never asks how many children a joint has.' },
    { q: 'Why count levels and not lines?', a: 'It makes the cut at the top fit in: nothing left means 0 levels. Counted in lines, the height of a tree is one less than its number of levels, and an empty tree would need a rule of its own, often -1.' },
  ],
  related: ['depth-of-a-binary-tree', 'height-for-every-root', 'size-of-every-subtree', 'preorder-walk-of-a-tree'],
}
