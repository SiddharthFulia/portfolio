// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// Chambers one below the other, at most 480, and below the last one the rest in full levels. All numbers differ.
function deep(n) {
  const long = n < 4 ? n : Math.min(480, n >> 1), number = (i) => i + 1, cells = [number(0)]
  for (let i = 1; i < long; i++) cells.push(number(i), null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push(number(i))
  return cells
}
const steps = (n) => `${n} ${n === 1 ? 'step' : 'steps'}`
const listed = (values) => values.join(', ').replace(/, (?=[^,]*$)/, ' and ')

export default {
  rank: 476,
  title: 'All nodes at distance k',
  also: ['all nodes distance k in binary tree', 'nodes k steps away from a target', 'k-th ring around a node'],
  level: 'medium',
  sections: ['tree-techniques'],
  tags: ['tree', 'breadth-first search', 'depth-first search', 'hash map', 'recursion'],
  topics: ['trees', 'graph-traversal'],
  about: 'An ant walks k tunnels through its nest without turning round, up or down. In which chambers can it end?',

  task: [
    'An ant nest is a binary tree. Its `root` is the chamber right below the entrance, and from each chamber at most two tunnels lead further down. All chambers have different numbers.',
    'An ant sits in the chamber `start`. It walks through exactly `k` tunnels, up or down as it likes, but it never turns round in a tunnel or a chamber to go back the way it came. Return the numbers of all chambers where it can end. The order does not matter. With `k` = 0 it stays where it is. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'chambersAt',
    takes: {
      root: { type: 'tree', label: 'Chambers, level by level', min: 1, max: 1000000, least: 1, upTo: 50000, most: 11 },
      start: { type: 'int', label: 'Chamber of the ant', min: 1, max: 1000000 },
      k: { type: 'int', label: 'Number of tunnels', min: 0, max: 1000 },
    },
    gives: 'int[]',
    valid({ root, start }) {
      const numbers = root.filter((x) => x !== null)
      if (new Set(numbers).size !== numbers.length) return 'Chambers: every number may occur only once.'
      return numbers.includes(start) ? undefined : `Chamber of the ant: there is no chamber ${start}.`
    },
  },
  same: 'any order',
  examples: [
    { in: { root: [80, 30, 60, 90, 50, null, 20, 40, null, 70, 10, null, null, null, null, null, null, null, 15], start: 50, k: 2 }, out: [15, 90, 80], why: 'Down over 10 to 15. Up to 30 and down to 90. Or up twice to 80. The 60 would be the third tunnel.' },
    { in: { root: [12, 34, 56], start: 34, k: 2 }, out: [56], why: 'The only way with two tunnels goes over the 12 to the other side.' },
    { in: { root: [12, 34, 56], start: 34, k: 3 }, out: [], why: 'After two tunnels the nest ends, and turning round is not allowed.' },
  ],
  limits: [
    { is: '1 to 50,000 chambers', so: 'The answer can have thousands of chambers. Measuring the way to each one by itself takes too long in a deep nest.' },
    { is: 'At most 500 levels', so: 'A recursion has at most 500 open calls. Two chambers are never more than 998 tunnels apart.', met: ({ root }) => levels(root) === 500 },
    { is: 'All numbers are different, from 1 to 1,000,000', so: 'The number of a chamber is enough to find it and to tell it from the others.' },
    { is: 'k from 0 to 1,000', so: 'The way can be longer than the nest allows. Then the answer is empty.' },
  ],
  hints: [
    'The chambers below the start are easy to find. Which other ways are there, and what do they all begin with?',
    'A node of the tree only knows its children. What would you have to note so that the ant can also go up?',
    'Every way that is not only downwards goes up some tunnels, turns into the other side, and goes down from there. If it goes up a steps, how many are left for the way down?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the nest' } },
    *steps({ root: cells, start, k }) {
      const draw = (say, tone = {}, notes = {}) => ({ say, vars: { start, k }, tree: { cells, tone, notes } })
      yield draw(`The ant sits in chamber ${start}. It walks through exactly ${k} tunnels. Where can it end?`, { now: [4] })
      yield draw('Down over the 10 it comes to the 15. That is one of the chambers we want.', { now: [4], pair: [10], good: [18] }, { 10: 1, 18: 2 })
      yield draw('Tunnels go both ways. Up to 30 and down on the other side it reaches the 90.', { now: [4], pair: [1], good: [3, 18] }, { 1: 1, 3: 2, 18: 2 })
      yield draw('Twice up it comes to the 80.', { now: [4], pair: [1], good: [0, 3, 18] }, { 0: 2, 1: 1, 3: 2, 18: 2 })
      yield draw('Up to 30 and back into the 50 are two tunnels as well, but the ant never turns round. The 50 does not count.', { bad: [4, 1] }, { 1: 1 })
      yield draw('70 and 10 are too near, 60 and 40 are three tunnels away. The answer is 15, 90 and 80, in any order.', { now: [4], good: [0, 3, 18], bad: [9, 10, 2, 7] }, { 0: 2, 2: 3, 3: 2, 7: 3, 9: 1, 10: 1, 18: 2 })
    },
  },
  hidden: [
    { name: 'One chamber, no tunnel', in: { root: [7], start: 7, k: 0 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One chamber, but one tunnel to walk', in: { root: [7], start: 7, k: 1 }, breaks: 'Code that takes everything up to k steps away.', catches: ['Takes everything up to k steps away'] },
    { name: 'The ant stays where it is', in: { root: [4, 2, 6, 1, 3], start: 2, k: 0 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'From the top chamber', in: { root: [5, 3, 8, 1, null, 7, 9], start: 5, k: 2 }, breaks: 'Code that takes everything up to k steps away.', catches: ['Takes everything up to k steps away'] },
    { name: 'All neighbours', in: { root: [5, 3, 8, 1, 4], start: 3, k: 1 }, breaks: 'Code that looks only at what lies below the ant.', catches: ['Looks only at what lies below the ant', 'Takes everything up to k steps away'] },
    { name: 'From the lowest left to the lowest right', in: { root: [1, 2, 3, 4, 5, 6, 7], start: 4, k: 4 }, breaks: 'Code that forgets the tunnel into the other side.', catches: ['Looks only at what lies below the ant', 'Goes back down on the side the ant came from', 'Takes everything up to k steps away', 'Forgets the tunnel into the other side'] },
    { name: 'Turning at every height', in: { root: [9, 5, 6, 3, 4, 7, 8, 1, 2], start: 1, k: 3 }, breaks: 'Code that goes back down on the side the ant came from.', catches: ['Looks only at what lies below the ant', 'Goes back down on the side the ant came from', 'Takes everything up to k steps away', 'Forgets the tunnel into the other side'] },
    { name: 'A nest without a fork', in: { root: [1, null, 1000000, null, 3, null, 4, null, 5], start: 3, k: 2 }, breaks: 'Code that goes back down on the side the ant came from, or that looks only at what lies below the ant.', catches: ['Looks only at what lies below the ant', 'Goes back down on the side the ant came from', 'Takes everything up to k steps away'] },
    { name: '500 levels, 499 tunnels up', in: { root: [1, ...Array.from({ length: 997 }, (_, i) => (i % 2 ? null : i / 2 + 2))], start: 500, k: 499 }, breaks: 'Code that goes back down on the side the ant came from, or that looks only at what lies below the ant.', catches: ['Looks only at what lies below the ant', 'Goes back down on the side the ant came from', 'Takes everything up to k steps away'] },
    { name: 'More tunnels than there are', in: { root: [1, 2, 3], start: 2, k: 1000 }, breaks: 'Code that takes everything up to k steps away.', catches: ['Takes everything up to k steps away'] },
    { name: 'No tunnel at all, the largest number', in: { root: [1000000, 1], start: 1000000, k: 0 }, breaks: 'Code that always takes a first step. With k = 0 the ant stays where it is.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that forgets the tunnel into the other side, or that goes back down on the side the ant came from.', catches: ['Looks only at what lies below the ant', 'Goes back down on the side the ant came from', 'Takes everything up to k steps away', 'Forgets the tunnel into the other side'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Code that forgets the tunnel into the other side, or that looks only at what lies below the ant.', catches: ['Looks only at what lies below the ant', 'Goes back down on the side the ant came from', 'Takes everything up to k steps away', 'Forgets the tunnel into the other side'], near: ['measure-each: python'] },
  ],
  random(r, n = r.int(1, 11)) {
    const top = n > 11 ? 3 * n : 40, taken = new Set()
    const root = r.tree(n).map((v) => { if (v === null) return null; let x; do x = r.int(1, top); while (taken.has(x)); taken.add(x); return x })
    return { root, start: r.pick([...taken]), k: n > 11 ? r.int(10, 16) : r.int(0, 4) }
  },
  worst: (n) => ({ root: deep(n), start: n, k: 12 }),

  approaches: [
    {
      id: 'measure-each',
      name: 'Measure the way to every chamber',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'For each of the n chambers its way from the entrance is compared with that of the ant, up to h chambers in a nest with h levels.',
      idea: [
        'Write down the way from the top chamber to the ant. For every other chamber do the same and lay the two ways side by side. As long as they are equal, both walk together. Behind that they part.',
        'The ant has to go up what is left of its own way, and then down what is left of the other one. Both rests together are the number of tunnels. If it is `k`, the chamber counts.',
      ],
      right: 'Between two chambers of a tree there is only one way without turning round. It climbs to the last chamber that both ways have in common and goes down from there. So the two rests are exactly its tunnels, and every chamber is measured once.',
      use: 'When only a few distances are wanted. For two given chambers it is the quickest thing to write.',
      views: { tree: { type: 'tree', label: 'the nest' }, ant: { type: 'row', label: 'way from the top to the ant', index: false }, other: { type: 'row', label: 'way from the top to this chamber', index: false } },
      *steps({ root: cells, start, k }) {
        const kids = kidsOf(cells), way = [], found = [], goal = []
        const search = (i) => { if (i === null) return false; goal.push(i); if (cells[i] === start || search(kids[i][0]) || search(kids[i][1])) return true; goal.pop(); return false }
        search(0)
        const names = (list) => list.map((i) => cells[i]), done = [], hits = []
        yield { at: 'way', say: `First the way from the top chamber to the ant: ${names(goal).join(', ')}. Every other way is laid below it.`, vars: { k, found }, tree: { cells, tone: { pair: goal.slice(0, -1), now: [goal.at(-1)] } }, ant: { cells: names(goal) }, other: { cells: [] } }
        function* walk(i) {
          if (i === null) return
          way.push(i)
          let same = 0
          while (same < way.length && way[same] === goal[same]) same++
          const up = goal.length - same, down = way.length - same, hit = up + down === k, common = Array.from({ length: same }, (_, x) => x)
          if (hit) { found.push(cells[i]); hits.push(i) }
          const last = cells[way[same - 1]]
          yield {
            at: ['share', 'measure', ...(hit ? ['hit'] : [])], vars: { k, found },
            say: `${cells[i]}: both ways ${same === way.length && same === goal.length ? 'are the same' : `are the same down to ${last}`}. ${up} up and ${down} down make ${up + down}${hit ? `, so ${cells[i]} counts.` : up + down < k ? ', too near.' : ', too far.'}`,
            tree: { cells, tone: { kept: done.filter((x) => !hits.includes(x)), pair: [...goal.slice(same - 1), ...way.slice(same - 1, -1)], good: hits, ...(hit ? {} : { bad: [i] }), now: hit ? [] : goal.slice(-1).filter((x) => x !== i) } },
            ant: { cells: names(goal), tone: { kept: common, pair: Array.from({ length: up }, (_, x) => same + x) } }, other: { cells: names(way), tone: { kept: common, [hit ? 'good' : 'bad']: Array.from({ length: down }, (_, x) => same + x) } },
          }
          done.push(i)
          yield* walk(kids[i][0])
          yield* walk(kids[i][1])
          way.pop()
        }
        yield* walk(0)
        yield { at: 'end', say: `All ${done.length} chambers are measured. ${found.length ? `At distance ${k} ${found.length === 1 ? 'lies' : 'lie'} ${listed(found)}.` : `None is ${steps(k)} away.`}`, vars: { k, found }, tree: { cells, tone: { good: hits } }, other: { cells: [] } }
        return found
      },
      code: {
        python: `
def way_to(node, start):
    if not node:
        return []
    if node.value == start:
        return [start]
    rest = way_to(node.left, start) or way_to(node.right, start)
    return [node.value] + rest if rest else []

def chambers_at(root, start, k):
    ant = way_to(root, start)                              #@ way
    found, way = [], []

    def walk(node):
        if not node:
            return
        way.append(node.value)
        same = 0
        while same < min(len(way), len(ant)) and way[same] == ant[same]:
            same += 1                                      #@ share
        tunnels = len(way) - same + len(ant) - same        #@ measure
        if tunnels == k:                                   #@ measure
            found.append(node.value)                       #@ hit
        walk(node.left)
        walk(node.right)
        way.pop()

    walk(root)
    return found                                           #@ end
`,
        js: `
function wayTo(node, start) {
  if (!node) return [];
  if (node.value === start) return [node];
  let rest = wayTo(node.left, start);
  if (!rest.length) rest = wayTo(node.right, start);
  return rest.length ? [node, ...rest] : [];
}

function chambersAt(root, start, k) {
  const ant = wayTo(root, start);                          //@ way
  const found = [], way = [];
  function walk(node) {
    if (!node) return;
    way.push(node);
    let same = 0;
    while (same < way.length && way[same] === ant[same]) { same++; }  //@ share
    const tunnels = way.length - same + ant.length - same;            //@ measure
    if (tunnels === k) found.push(node.value);             //@ measure hit
    walk(node.left);
    walk(node.right);
    way.pop();
  }
  walk(root);
  return found;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<TreeNode> ant, way;
  static List<Integer> found;

  static List<Integer> chambersAt(TreeNode root, int start, int k) {
    ant = new ArrayList<>();
    way = new ArrayList<>();
    found = new ArrayList<>();
    search(root, start);                                   //@ way
    walk(root, k);
    return found;                                          //@ end
  }

  static boolean search(TreeNode node, int start) {
    if (node == null) return false;
    ant.add(node);
    if (node.value == start) return true;
    if (search(node.left, start) || search(node.right, start)) return true;
    ant.remove(ant.size() - 1);
    return false;
  }

  static void walk(TreeNode node, int k) {
    if (node == null) return;
    way.add(node);
    int same = 0, most = Math.min(way.size(), ant.size());
    while (same < most && way.get(same) == ant.get(same)) same++;     //@ share
    int tunnels = way.size() - same + ant.size() - same;   //@ measure
    if (tunnels == k) found.add(node.value);               //@ measure hit
    walk(node.left, k);
    walk(node.right, k);
    way.remove(way.size() - 1);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool searchFor(TreeNode* node, int start, vector<TreeNode*>& ant) {
  if (!node) return false;
  ant.push_back(node);
  if (node->value == start) return true;
  if (searchFor(node->left, start, ant) || searchFor(node->right, start, ant)) return true;
  ant.pop_back();
  return false;
}

void walk(TreeNode* node, int k, const vector<TreeNode*>& ant, vector<TreeNode*>& way,
          vector<int>& found) {
  if (!node) return;
  way.push_back(node);
  size_t same = 0;
  while (same < way.size() && same < ant.size() && way[same] == ant[same]) same++;  //@ share
  int tunnels = way.size() - same + ant.size() - same;     //@ measure
  if (tunnels == k) found.push_back(node->value);          //@ measure hit
  walk(node->left, k, ant, way, found);
  walk(node->right, k, ant, way, found);
  way.pop_back();
}

vector<int> chambersAt(TreeNode* root, int start, int k) {
  vector<TreeNode*> ant, way;
  vector<int> found;
  searchFor(root, start, ant);                             //@ way
  walk(root, k, ant, way, found);
  return found;                                            //@ end
}
`,
      },
    },
    {
      id: 'spread-out',
      name: 'Note who is above, then spread out in rings',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk notes the chamber above each of the n chambers. After that every chamber joins at most one ring, and it looks at three neighbours.',
      idea: [
        'A node knows only what is below it. So go through the nest once and note in a map which chamber lies above which. Now every chamber knows all its neighbours, up to three.',
        'Then spread out from the ant. Ring 0 is its own chamber. The next ring is made of all neighbours of the last one, except for the chamber from which you came. Ring `k` is the answer.',
      ],
      right: 'If ring 3 holds all chambers three tunnels away, then every way with a fourth tunnel goes on from one of them. Leaving out the chamber you came from forbids turning round and nothing else. In a tree there are no other ways to a chamber you have seen, so nobody turns up twice, and no list of visited chambers is needed.',
      use: 'The way to think of it first. In a network with circles it works too, if you also keep a list of the points already visited.',
      views: { tree: { type: 'tree', label: 'the nest, below: tunnels from the ant' }, above: { type: 'map', label: 'above: chamber, the one above it' } },
      *steps({ root: cells, start, k }) {
        const kids = kidsOf(cells), above = new Map(), notes = {}, inner = []
        const draw = (at, say, tone, vars, mark = []) => ({ at, say, vars: { k, ...vars }, tree: { cells, tone, notes: { ...notes } }, above: { pairs: [...above].filter(([, a]) => a !== null).map(([i, a]) => [cells[i], cells[a]]), tone: { now: mark } } })
        const note = (i, parent) => { if (i === null) return; above.set(i, parent); note(kids[i][0], i); note(kids[i][1], i) }
        note(0, null)
        const first = cells.indexOf(start)
        yield draw('above', `Go through the nest once and note for each chamber the one above it. ${above.size > 1 ? 'Now the ant can go up as well.' : 'Here there is only one.'}`, { now: [first] }, {})
        let ring = [[first, null]]
        notes[first] = 0
        yield draw('begin', `Ring 0 is chamber ${start} alone, where the ant sits.`, { now: [first] }, { ring: 0 })
        for (let d = 1; d <= k && ring.length; d++) {
          const next = [], up = [], back = ring.filter(([, from]) => from !== null).map(([, from]) => cells[from])
          for (const [i, from] of ring) for (const to of [...kids[i], above.get(i)]) if (to !== null && to !== from) { next.push([to, i]); if (to === above.get(i)) up.push(cells[i]) }
          inner.push(...ring.map(([i]) => i))
          for (const [i] of next) notes[i] = d
          const were = [...new Set(back)]
          yield draw(next.length ? ['spread', 'onward'] : 'spread', next.length ? `Ring ${d}: all neighbours of ${listed(ring.map(([i]) => cells[i]))}${were.length ? `, but not back to ${listed(were)}` : ''}. That gives ${listed(next.map(([i]) => cells[i]))}.` : `From ${listed(ring.map(([i]) => cells[i]))} no tunnel leads on, except back. Ring ${d} is empty.`, { kept: inner, now: next.map(([i]) => i) }, { ring: d }, up)
          ring = next
        }
        const answer = ring.map(([i]) => cells[i])
        yield draw('end', answer.length ? `After ${steps(k)} the ring is ${listed(answer)}. That is the answer.` : `There is no ring ${k}, so the answer is empty.`, { kept: inner, good: ring.map(([i]) => i) }, { ring: k })
        return answer
      },
      code: {
        python: `
def chambers_at(root, start, k):
    above, first = {}, None

    def note(node, parent):
        nonlocal first
        if not node:
            return
        above[node] = parent                               #@ above
        if node.value == start:
            first = node
        note(node.left, node)
        note(node.right, node)

    note(root, None)
    ring = [(first, None)]                                 #@ begin
    for _ in range(k):
        following = []
        for node, came in ring:
            for to in (node.left, node.right, above[node]):    #@ spread
                if to and to is not came:
                    following.append((to, node))           #@ onward
        ring = following
    return [node.value for node, _ in ring]                #@ end
`,
        js: `
function chambersAt(root, start, k) {
  const above = new Map();
  let first = null;
  function note(node, parent) {
    if (!node) return;
    above.set(node, parent);                               //@ above
    if (node.value === start) first = node;
    note(node.left, node);
    note(node.right, node);
  }
  note(root, null);
  let ring = [[first, null]];                              //@ begin
  for (let step = 0; step < k; step++) {
    const next = [];
    for (const [node, came] of ring) {
      for (const to of [node.left, node.right, above.get(node)]) {   //@ spread
        if (to && to !== came) next.push([to, node]);      //@ spread onward
      }
    }
    ring = next;
  }
  return ring.map(([node]) => node.value);                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> chambersAt(TreeNode root, int start, int k) {
    Map<TreeNode, TreeNode> above = new HashMap<>();
    note(root, null, above);                               //@ above
    TreeNode first = null;
    for (TreeNode node : above.keySet()) if (node.value == start) first = node;
    List<TreeNode[]> ring = new ArrayList<>();
    ring.add(new TreeNode[] {first, null});                //@ begin
    for (int step = 0; step < k; step++) {
      List<TreeNode[]> next = new ArrayList<>();
      for (TreeNode[] entry : ring) {
        TreeNode node = entry[0], came = entry[1];
        for (TreeNode to : new TreeNode[] {node.left, node.right, above.get(node)}) {  //@ spread
          if (to != null && to != came) next.add(new TreeNode[] {to, node});           //@ spread onward
        }
      }
      ring = next;
    }
    List<Integer> found = new ArrayList<>();
    for (TreeNode[] entry : ring) found.add(entry[0].value);
    return found;                                          //@ end
  }

  static void note(TreeNode node, TreeNode parent, Map<TreeNode, TreeNode> above) {
    if (node == null) return;
    above.put(node, parent);                               //@ above
    note(node.left, node, above);
    note(node.right, node, above);
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

void note(TreeNode* node, TreeNode* parent, unordered_map<TreeNode*, TreeNode*>& above) {
  if (!node) return;
  above[node] = parent;                                    //@ above
  note(node->left, node, above);
  note(node->right, node, above);
}

vector<int> chambersAt(TreeNode* root, int start, int k) {
  unordered_map<TreeNode*, TreeNode*> above;
  note(root, nullptr, above);
  TreeNode* first = nullptr;
  for (auto& entry : above) if (entry.first->value == start) first = entry.first;
  vector<pair<TreeNode*, TreeNode*>> ring{{first, nullptr}};   //@ begin
  for (int step = 0; step < k; step++) {
    vector<pair<TreeNode*, TreeNode*>> next;
    for (auto [node, came] : ring) {
      for (TreeNode* to : {node->left, node->right, above[node]}) {  //@ spread
        if (to && to != came) next.push_back({to, node});  //@ spread onward
      }
    }
    ring = next;
  }
  vector<int> found;
  for (auto& entry : ring) found.push_back(entry.first->value);
  return found;                                            //@ end
}
`,
      },
    },
    {
      id: 'turn-above',
      name: 'Climb from the ant and turn at each chamber above',
      time: 'O(n)', space: 'O(h)',
      cost: 'The search for the ant visits each chamber once at most, and so do the ways down into the other sides. Nothing is stored but the open calls, one for each of the h levels.',
      idea: [
        'Every way of the ant goes up first, maybe not at all, and then only down. So look at the chambers above it one after the other as turning points. If one of them lies `up` tunnels above the ant, there are `k - up` left for the way down.',
        'The recursion comes by all of them without a map: once the ant is found, each call on the way back knows how far below it the ant sits. It counts itself if nothing is left, or sends the rest of the way into its **other** side.',
      ],
      right: 'A way without turning round has exactly one highest chamber, and so it is found at exactly one turning point. From there it may not go down where the ant came from, since that would be the same tunnel back. The first tunnel into the other side costs one step, so `k - up - 1` are left below it.',
      use: 'When memory is short, or when no map of nodes is at hand. It is a little harder to get right than the rings.',
      views: { tree: { type: 'tree', label: 'the nest, below: steps up from the ant' } },
      *steps({ root: cells, start, k }) {
        const kids = kidsOf(cells), found = [], hits = [], seen = [], notes = {}, way = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { k, ...vars, found }, tree: { cells, tone: { kept: seen.filter((i) => !hits.includes(i)), pair: way, good: hits, ...tone }, notes: { ...notes } } })
        function down(i, left, passed) { if (i === null) return; if (left === 0) { found.push(cells[i]); hits.push(i); return } passed.push(i); down(kids[i][0], left - 1, passed); down(kids[i][1], left - 1, passed) }
        function* climb(i) {
          if (i === null) return -1
          const v = cells[i]
          if (v === start) {
            const passed = [], had = found.length
            down(i, k, passed)
            notes[i] = 0
            seen.push(...passed)
            const news = found.slice(had)
            yield draw(news.length || k === 0 ? ['start', 'deep'] : 'start', `Here is the ant. ${k === 0 ? 'It does not walk at all, so its own chamber is the answer.' : `First only downwards: ${news.length ? `exactly ${steps(k)} below it ${news.length === 1 ? 'lies' : 'lie'} ${listed(news)}` : `no chamber lies ${steps(k)} below it`}.`}`, { now: k ? [i] : [] }, { up: 0 })
            return 0
          }
          yield draw('search', way.length ? `${v} is not ${start}. ${kids[i].some((x) => x !== null) ? 'Look below it.' : 'Nothing is below it, so go back.'}` : `Where is the ant? ${v} at the top is not ${start}, so look on both sides below it.`, { now: [i] })
          for (const [side, other] of [kids[i], [...kids[i]].reverse()]) {
            way.push(i)
            const below = yield* climb(side)
            way.pop()
            if (below < 0) { if (side !== null) seen.push(side); continue }
            const up = below + 1, rest = k - up, passed = [], had = found.length
            notes[i] = up
            seen.push(side)
            if (rest === 0) { found.push(v); hits.push(i) } else if (rest > 0) down(other, rest - 1, passed)
            const news = found.slice(had)
            seen.push(...passed)
            const text = rest < 0 ? `That is farther than ${k} already.` : rest === 0 ? `That is the whole way, so ${v} itself counts.`
              : `${steps(rest)} ${rest === 1 ? 'is' : 'are'} left. ${other === null ? 'There is no other side to turn into.' : `Turn into the other side${rest === 1 ? '' : ` and go on down`}: ${news.length ? `${listed(news)} ${news.length === 1 ? 'counts' : 'count'}` : 'it is not deep enough'}.`}`
            yield draw(rest === 0 ? ['turn', 'self'] : rest > 0 ? ['turn', 'other'] : 'turn', `Back at ${v}, ${steps(up)} above the ant. ${text}`, { now: rest === 0 ? [] : [i] }, { up })
            return up
          }
          return -1
        }
        yield* climb(0)
        yield draw('end', `Every chamber above the ant had its turn. ${found.length ? `The answer is ${listed(found)}.` : 'Nothing was found: the answer is empty.'}`, { kept: [], pair: [] })
        return found
      },
      code: {
        python: `
def chambers_at(root, start, k):
    found = []

    def down(node, left):
        if not node:
            return
        if left == 0:
            found.append(node.value)                       #@ deep
        else:
            down(node.left, left - 1)
            down(node.right, left - 1)

    def climb(node):
        if not node:
            return -1
        if node.value == start:
            down(node, k)                                  #@ start
            return 0
        for side, other in ((node.left, node.right), (node.right, node.left)):
            below = climb(side)                            #@ search
            if below >= 0:
                up = below + 1                             #@ turn
                if up == k:
                    found.append(node.value)               #@ self
                elif up < k:
                    down(other, k - up - 1)                #@ other
                return up
        return -1

    climb(root)
    return found                                           #@ end
`,
        js: `
function chambersAt(root, start, k) {
  const found = [];
  function down(node, left) {
    if (!node) return;
    if (left === 0) { found.push(node.value); return; }    //@ deep
    down(node.left, left - 1);
    down(node.right, left - 1);
  }
  function climb(node) {
    if (!node) return -1;
    if (node.value === start) {
      down(node, k);                                       //@ start
      return 0;
    }
    for (const [side, other] of [[node.left, node.right], [node.right, node.left]]) {
      const below = climb(side);                           //@ search
      if (below < 0) continue;
      const up = below + 1;                                //@ turn
      if (up === k) found.push(node.value);                //@ self
      else if (up < k) down(other, k - up - 1);            //@ other
      return up;
    }
    return -1;
  }
  climb(root);
  return found;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> found;

  static List<Integer> chambersAt(TreeNode root, int start, int k) {
    found = new ArrayList<>();
    climb(root, start, k);
    return found;                                          //@ end
  }

  static void down(TreeNode node, int left) {
    if (node == null) return;
    if (left == 0) { found.add(node.value); return; }      //@ deep
    down(node.left, left - 1);
    down(node.right, left - 1);
  }

  static int climb(TreeNode node, int start, int k) {
    if (node == null) return -1;
    if (node.value == start) {
      down(node, k);                                       //@ start
      return 0;
    }
    TreeNode other = node.right;
    int below = climb(node.left, start, k);                //@ search
    if (below < 0) {
      other = node.left;
      below = climb(node.right, start, k);                 //@ search
    }
    if (below < 0) return -1;
    int up = below + 1;                                    //@ turn
    if (up == k) found.add(node.value);                    //@ self
    else if (up < k) down(other, k - up - 1);              //@ other
    return up;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void down(TreeNode* node, int left, vector<int>& found) {
  if (!node) return;
  if (left == 0) { found.push_back(node->value); return; } //@ deep
  down(node->left, left - 1, found);
  down(node->right, left - 1, found);
}

int climb(TreeNode* node, int start, int k, vector<int>& found) {
  if (!node) return -1;
  if (node->value == start) {
    down(node, k, found);                                  //@ start
    return 0;
  }
  TreeNode* other = node->right;
  int below = climb(node->left, start, k, found);          //@ search
  if (below < 0) {
    other = node->left;
    below = climb(node->right, start, k, found);           //@ search
  }
  if (below < 0) return -1;
  int up = below + 1;                                      //@ turn
  if (up == k) found.push_back(node->value);               //@ self
  else if (up < k) down(other, k - up - 1, found);         //@ other
  return up;
}

vector<int> chambersAt(TreeNode* root, int start, int k) {
  vector<int> found;
  climb(root, start, k, found);
  return found;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at what lies below the ant',
      js: `
function chambersAt(root, start, k) {
  const search = (node) => (!node || node.value === start ? node : search(node.left) || search(node.right));
  let level = [search(root)];
  for (let i = 0; i < k; i++) level = level.flatMap((node) => [node.left, node.right].filter((x) => x));
  return level.map((node) => node.value);
}
`,
    },
    {
      name: 'Goes back down on the side the ant came from',
      js: `
function chambersAt(root, start, k) {
  const found = [];
  const down = (node, left) => {
    if (!node || left < 0) return;
    if (left === 0) found.push(node.value);
    down(node.left, left - 1);
    down(node.right, left - 1);
  };
  const climb = (node) => {
    if (!node) return -1;
    let up = node.value === start ? 0 : Math.max(climb(node.left), climb(node.right));
    if (up < 0) return -1;
    if (node.value !== start) up++;
    down(node, k - up);
    return up;
  };
  climb(root);
  return found;
}
`,
    },
    {
      name: 'Takes everything up to k steps away',
      js: `
function chambersAt(root, start, k) {
  const near = new Map(), edges = new Map();
  const note = (node, parent) => {
    if (!node) return;
    edges.set(node.value, [node.left, node.right, parent].filter((x) => x).map((x) => x.value));
    note(node.left, node);
    note(node.right, node);
  };
  note(root, null);
  near.set(start, 0);
  for (const [value, steps] of near) {
    if (steps < k) for (const to of edges.get(value)) if (!near.has(to)) near.set(to, steps + 1);
  }
  return [...near.keys()];
}
`,
    },
    {
      name: 'Forgets the tunnel into the other side',
      js: `
function chambersAt(root, start, k) {
  const found = [];
  const down = (node, left) => {
    if (!node) return;
    if (left === 0) return void found.push(node.value);
    down(node.left, left - 1);
    down(node.right, left - 1);
  };
  const climb = (node) => {
    if (!node) return -1;
    if (node.value === start) return down(node, k), 0;
    for (const [side, other] of [[node.left, node.right], [node.right, node.left]]) {
      const below = climb(side);
      if (below < 0) continue;
      const up = below + 1;
      if (up === k) found.push(node.value);
      else if (up < k) down(other, k - up);
      return up;
    }
    return -1;
  };
  climb(root);
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Searching only downwards', text: 'The arrows of a tree point down, but the tunnels go both ways. Most chambers of a ring usually lie on the other side of some chamber above the ant.', wrong: 'Looks only at what lies below the ant', shows: { root: [1, 2, 3], start: 2, k: 1 } },
    { title: 'Turning round at a chamber above', text: 'From a chamber above, only the side is new from which the ant did not come. If you search below the whole chamber, you find chambers that are nearer than `k`, even the start itself.', wrong: 'Goes back down on the side the ant came from', shows: { root: [6, 4], start: 4, k: 2 } },
    { title: 'Collecting the whole neighbourhood', text: 'Asked for is ring `k`, not everything inside it. The rings before are only steps on the way.', wrong: 'Takes everything up to k steps away', shows: { root: [5, 9], start: 5, k: 1 } },
    { title: 'Being off by one at the turn', text: 'After going up `up` tunnels, the first one into the other side counts too. The chamber there is `up + 1` away, so only `k - up - 1` tunnels are left below it.', wrong: 'Forgets the tunnel into the other side', shows: { root: [3, 1, 8], start: 1, k: 2 } },
  ],
  questions: [
    { q: 'Why can the ant not reach a chamber on two ways?', a: 'In a tree there is exactly one way between two chambers if you never turn round. A second one would make a circle, and a tree has none. That is why the rings need no list of visited chambers.' },
    { q: 'What if the numbers were not all different?', a: 'Then `start` would not say which chamber is meant. You would hand over the node itself. The map should hold nodes and not numbers in any case, as it does here.' },
    { q: 'Can I turn the tree into a graph first?', a: 'Yes, that is what the map does. Note for each chamber all neighbours and run a breadth-first search from the start. It costs more memory, but there is no special case for going up.' },
    { q: 'How do I answer this for many starts?', a: 'With few questions repeat the search. With many of them on a large tree, one cuts the tree at its middle again and again and stores the distances to those middles.' },
  ],
  related: ['walk-a-graph-in-rings', 'lowest-common-ancestor', 'longest-way-between-two-nodes'],
}
