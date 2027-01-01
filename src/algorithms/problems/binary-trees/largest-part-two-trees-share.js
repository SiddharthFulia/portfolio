const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const messages = (n) => `${n} ${n === 1 ? 'message' : 'messages'}`
// The places behind key 1 and key 2 for each place in the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = [0], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// The places from the last one to the first, so that everything behind a message comes before it.
const backwards = (cells) => range(0, cells.length).filter((i) => cells[i] !== null).reverse()
// Everything that can follow after message i, and i itself.
const whole = (kids, i) => (i === null ? [] : [i, ...kids[i].flatMap((k) => whole(kids, k))])
// A menu as linked nodes, and back to the list level by level.
const nodesOf = (cells) => { const kids = kidsOf(cells), all = cells.map((v) => ({ v, l: null, r: null })); cells.forEach((v, i) => { if (v === null) return; const [l, r] = kids[i]; all[i].l = l === null ? null : all[l]; all[i].r = r === null ? null : all[r] }); return all.filter((t) => t.v !== null) }
const listed = (top) => { const cells = [], line = [top]; for (const t of line) { cells.push(t ? t.v : null); if (t) line.push(t.l, t.r) } while (cells.at(-1) === null) cells.pop(); return cells }
// Two menus of up to n messages. A section of the first one is hung into the second one.
function withShared(r, n, most) {
  const a = nodesOf(r.tree(n, 1, most)), size = new Map([[null, 0]])
  for (const t of [...a].reverse()) size.set(t, 1 + size.get(t.l) + size.get(t.r))
  const part = a.filter((t) => size.get(t) <= Math.max(1, n / 3)).reduce((x, y) => (size.get(y) > size.get(x) ? y : x))
  const b = nodesOf(r.tree(Math.max(1, n - size.get(part)), 1, most)), place = r.pick(b.filter((t) => !t.l || !t.r))
  if (!place.l) place.l = part; else place.r = part
  return { first: listed(a[0]), second: listed(b[0]) }
}
// One message after the other, sides says which key leads on: 0 for key 1, 1 for key 2.
const line = (values, sides) => { const cells = [values[0]]; values.slice(1).forEach((v, i) => cells.push(...(sides[i] ? [null, v] : [v, null]))); while (cells.at(-1) === null) cells.pop(); return cells }

export default {
  rank: 12016,
  title: 'Largest part two trees share',
  also: ['largest common subtree of two binary trees', 'biggest identical branch', 'hash consing of trees'],
  level: 'hard',
  sections: ['hashing'],
  parts: { 'binary-trees': 'compare-and-mirror' },
  tags: ['tree', 'hash map', 'sorting'],
  topics: ['trees', 'hash-tables'],
  about: 'Two telephone menus are trees of messages. How large is the largest section that is in both of them?',

  task: [
    'Two offices have a telephone menu each. Every node is a recorded message, and its value is the number of the recording. After a message the caller presses 1 or 2: key 1 leads to the left child, key 2 to the right one. Where no child is, the call ends.',
    'A section is a message together with everything that can follow after it. Two sections are the same if a caller can\'t tell them apart: the same message at the top, and behind each key the same again, down to the end of the call.',
    'You get the roots `first` and `second` of both menus. The offices want to record the largest section they share only once. Return how many messages it has, or 0 if there is none. The examples list each menu level by level, `null` is a key that leads nowhere.',
  ],
  call: {
    name: 'largestSharedSection',
    takes: {
      first: { type: 'tree', label: 'First menu, level by level', min: 1, max: 1000, least: 1, upTo: 50000, most: 8 },
      second: { type: 'tree', label: 'Second menu, level by level', min: 1, max: 1000, least: 1, upTo: 50000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: [7, 5, 2, 3, 8, 9], second: [5, 7, null, 5, 2, 3, 8, null, 9] }, out: 3, why: 'The 5 with the 3 and the 8 behind it is in both. The sections from the 7 on differ: after the 2 one menu plays the 9 on key 1, the other one on key 2.' },
    { in: { first: [6, 1], second: [1, null, 6] }, out: 0, why: 'Both messages are in both menus. But in the first one the call ends after the 1, in the second one after the 6.' },
    { in: { first: [4, 4, 4], second: [4, 4] }, out: 1, why: 'Only the 4 after which the call ends is in both.' },
  ],
  limits: [
    { is: '1 to 50,000 messages in each menu', so: 'Comparing every section of one menu with every section of the other makes 2.5 billion pairs.' },
    { is: 'Recordings from 1 to 1,000', so: 'The same recording is played at many places, so an equal message at the top says little.' },
    { is: 'Up to 50,000 levels', so: 'A menu can be one long line. A function that calls itself once per message gets too deep in most languages, so work with a list of nodes.', met: ({ first, second }) => Math.max(levels(first), levels(second)) === 50000 },
  ],
  hints: [
    'How would you compare two sections by hand? Which comparisons do you do again and again when you go through all pairs?',
    'Suppose you know already which sections behind key 1 and key 2 are the same. What is left to compare then, for two messages further up?',
    'Give equal sections the same number, and begin at the ends of the calls. Then each section is described by three numbers, however large it is.',
  ],
  asks: {
    views: { first: { type: 'tree', label: 'first menu' }, second: { type: 'tree', label: 'second menu' } },
    *steps({ first, second }) {
      const draw = (say, a, b) => ({ say, first: { cells: first, tone: a }, second: { cells: second, tone: b } })
      yield draw('Two menus. Key 1 leads to the left, key 2 to the right.', {}, {})
      yield draw('Both play a 7, then a 5 and a 2, and the rest looks alike too. Is that the same section?', { pair: range(0, 6) }, { pair: [1, 3, 4, 5, 6, 8] })
      yield draw('No. After the 2 the 9 is on key 1 in the first menu and on key 2 in the second one.', { bad: [2, 5] }, { bad: [4, 8] })
      yield draw('The second menu also begins with a 5, but other messages follow there.', { bad: [1] }, { bad: [0] })
      yield draw('This 5 is the same in both, down to the end of the call: three messages.', { good: [1, 3, 4] }, { good: [3, 5, 6] })
    },
  },
  hidden: [
    { name: 'One message each, the same', in: { first: [3], second: [3] }, breaks: 'Starting to count at two messages. A single one is a section as well.' },
    { name: 'The whole second menu is in the first', in: { first: [1, 6, null, 2, 8], second: [6, 2, 8] }, breaks: 'Comparing only from the two roots on. The second menu begins one level further down in the first one.' },
    { name: 'Two menus with own numbers', in: { first: [5, 3], second: [8, 4] }, breaks: 'A new map for the second menu. Then the first section of each menu gets number 1, although one is a 3 and the other one a 4.', catches: ['Begins the numbers anew for the second menu'] },
    { name: 'The keys are swapped', in: { first: [5, 2, 9], second: [5, 9, 2] }, breaks: 'Sorting what is behind the keys. Whoever presses 1 hears the 2 in one menu and the 9 in the other.', catches: ['Takes key 1 and key 2 for the same'] },
    { name: 'One key leads nowhere', in: { first: [8, null, 4], second: [8, 4] }, breaks: 'Writing down what follows without saying on which key.', catches: ['Leaves out the keys that lead nowhere'] },
    { name: 'Twins in one menu', in: { first: [9, 6, 6, 1, null, 1], second: [3, 1] }, breaks: 'Asking only whether a section was there before. The 6 with the 1 comes twice, but both times in the first menu.', catches: ['Is content with two in one menu'] },
    { name: 'Twins in the second menu', in: { first: [5, 2], second: [1, 4, 4, 2, null, 2] }, breaks: 'Asking in the second menu whether the map has the section, when its own ones are in there too. Nobody in the first menu hears a 4.', catches: ['Is content with two in one menu'] },
    { name: 'The second 5 is the right one', in: { first: [5, 1, 2], second: [4, 5, 5, null, null, 1, 2] }, breaks: 'Stopping at the first place with the same message. The first 5 ends the call, the second one goes on like in the first menu.', catches: ['Tries only the first place with the same message'] },
    { name: 'One message more at the end', in: { first: [6, 3, null, 4], second: [6, 3, null, 4, null, 1] }, breaks: 'Being content when the smaller section is used up. In the second menu a 1 follows after the 4, so all three sections differ.' },
    { name: 'Equal size, equal message', in: { first: [2, 7, null, 1], second: [3, 7, null, 2] }, breaks: 'Comparing the message at the top and the number of messages behind it. They don\'t say what follows.', catches: ['Compares only the top message and the size'] },
    { name: 'Three numbers that run together', size: 21, make: (r, n) => ({ first: line([1, ...Array(n - 1).fill(2)], Array(n).fill(0)), second: [12] }), breaks: 'Joining message, left and right number to one text without a gap. 1, 20, 0 and 12, 0, 0 both read 1200.', catches: ['Writes the three numbers without a gap'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Comparing all pairs. Most of them differ at the top already, but 2.5 billion looks are too many.', catches: ['every-pair'] },
    { name: 'Largest size, one long line', size: 50000, make: (r, n) => { const a = r.ints(n, 1, 1000), sides = r.ints(n, 0, 1), cut = n >> 1; return { first: line(a, sides), second: line(a.map((v, i) => (i < cut ? r.int(1, 1000) : v)), sides) } }, breaks: 'A function that calls itself 50,000 levels deep, and texts for each section, which would have billions of letters together.', catches: ['every-pair'] },
    { name: 'Largest size, only the last one differs', size: 50000, make: (r, n) => ({ first: Array(n).fill(7), second: [...Array(n - 1).fill(7), 8] }), breaks: 'Comparing until the first difference. It is the last message of all, and everything else is alike.', catches: ['every-pair'] },
  ],
  random: (r, n) => {
    if (n) return withShared(r, n, 1000)
    return r.int(0, 2) ? withShared(r, r.int(2, 7), 3) : { first: r.tree(r.int(1, 7), 1, 2), second: r.tree(r.int(1, 7), 1, 2) }
  },

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare each section with each other one',
      time: 'O(n · m · h)', space: 'O(n + m)', growth: false,
      cost: 'n messages in one menu and m in the other make n · m pairs, and a comparison can go down all h levels. Two menus of 50,000 messages have 2.5 billion pairs.',
      idea: [
        'Take each message of the first menu and each one of the second, and compare what follows. Walk through both sections at the same time, always with the same key. As soon as the messages differ or only one call ends, the two are not the same.',
        'If both walks reach all ends without a difference, count the messages on the way. Keep the largest count.',
      ],
      right: 'The comparison walks both sections with the same keys and stops at the first difference. So it gives a count exactly if the two are the same. Every pair is tried, so the largest shared section is among them.',
      use: 'For menus with a few hundred messages, and to check a faster way against it.',
      views: { first: { type: 'tree', label: 'first menu' }, second: { type: 'tree', label: 'second menu' } },
      *steps({ first, second }) {
        const kids = [kidsOf(first), kidsOf(second)], places = [first, second].map((cells) => backwards(cells).reverse())
        const draw = (at, say, vars, a = {}, b = {}) => ({ at, say, vars, first: { cells: first, tone: a }, second: { cells: second, tone: b } })
        let best = 0, found = [[], []]
        yield draw('begin', `Compare each of the ${places[0].length} messages in the first menu with each of the ${places[1].length} in the second one.`, { best })
        for (const i of places[0]) {
          const alike = places[1].filter((j) => second[j] === first[i])
          if (!alike.length) { yield draw('differ', `The second menu never plays the ${first[i]}, so every pair with it fails at the top.`, { best }, { bad: [i] }); continue }
          for (const j of alike) {
            const todo = [[i, j, i, 0]], a = [], b = []
            let gap = null
            while (todo.length && !gap) {
              const [x, y, above, key] = todo.pop()
              if (x === null && y === null) continue
              if (x === null || y === null || first[x] !== second[y]) { gap = [x, y, above, key, b.at(-1)]; break }
              a.push(x); b.push(y)
              todo.push([kids[0][x][1], kids[1][y][1], x, 2], [kids[0][x][0], kids[1][y][0], x, 1])
            }
            if (gap) {
              const [x, y, above, key] = gap, heard = (cells, p) => (p === null ? 'nothing' : `the ${cells[p]}`)
              yield draw('differ', `The ${first[i]} in both: after the ${first[above]}, key ${key} leads to ${heard(first, x)} in the first menu and to ${heard(second, y)} in the second. Not the same.`, { best }, { pair: a, bad: x === null ? [above] : [x] }, { pair: b, bad: y === null ? [b[a.indexOf(above)]] : [y] })
            } else {
              const better = a.length > best
              if (better) { best = a.length; found = [a, b] }
              yield draw(['same', ...(better ? ['best'] : [])], `The ${first[i]} in both: every key leads to the same, down to the end. ${a.length === 1 ? 'That is 1 message' : `Those are ${a.length} messages`}${better ? '.' : ', not more than before.'}`, { best }, { good: a }, { good: b })
            }
          }
        }
        yield draw('end', best ? `All pairs are done. The largest shared section has ${messages(best)}.` : 'All pairs are done, and no section is in both menus.', { best }, { good: found[0] }, { good: found[1] })
        return best
      },
      code: {
        python: `
def largest_shared_section(first, second):
    def listed(top):
        nodes = [top]
        for node in nodes:
            nodes += [child for child in (node.left, node.right) if child]
        return nodes

    def size_if_same(a, b):
        todo, size = [(a, b)], 0
        while todo:
            a, b = todo.pop()
            if not a and not b:
                continue
            if not a or not b or a.value != b.value:
                return 0                                 #@ differ
            size += 1
            todo += [(a.right, b.right), (a.left, b.left)]
        return size                                      #@ same

    best = 0                                             #@ begin
    others = listed(second)                              #@ begin
    for a in listed(first):
        for b in others:
            size = size_if_same(a, b)
            if size > best:
                best = size                              #@ best
    return best                                          #@ end
`,
        js: `
function largestSharedSection(first, second) {
  function listed(top) {
    const nodes = [top];
    for (const node of nodes) {
      for (const child of [node.left, node.right]) if (child) nodes.push(child);
    }
    return nodes;
  }

  function sizeIfSame(a, b) {
    const todo = [[a, b]];
    let size = 0;
    while (todo.length) {
      [a, b] = todo.pop();
      if (!a && !b) continue;
      if (!a || !b || a.value !== b.value) return 0;     //@ differ
      size++;
      todo.push([a.right, b.right], [a.left, b.left]);
    }
    return size;                                         //@ same
  }

  let best = 0;                                          //@ begin
  const others = listed(second);                         //@ begin
  for (const a of listed(first)) {
    for (const b of others) {
      const size = sizeIfSame(a, b);
      if (size > best) best = size;                      //@ best
    }
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestSharedSection(TreeNode first, TreeNode second) {
    int best = 0;                                        //@ begin
    List<TreeNode> others = listed(second);              //@ begin
    for (TreeNode a : listed(first)) {
      for (TreeNode b : others) {
        int size = sizeIfSame(a, b);
        if (size > best) best = size;                    //@ best
      }
    }
    return best;                                         //@ end
  }

  static List<TreeNode> listed(TreeNode top) {
    List<TreeNode> nodes = new ArrayList<>(List.of(top));
    for (int i = 0; i < nodes.size(); i++) {
      TreeNode node = nodes.get(i);
      if (node.left != null) nodes.add(node.left);
      if (node.right != null) nodes.add(node.right);
    }
    return nodes;
  }

  static int sizeIfSame(TreeNode top, TreeNode other) {
    Deque<TreeNode[]> todo = new ArrayDeque<>();
    todo.push(new TreeNode[] {top, other});
    int size = 0;
    while (!todo.isEmpty()) {
      TreeNode[] pair = todo.pop();
      TreeNode a = pair[0], b = pair[1];
      if (a == null && b == null) continue;
      if (a == null || b == null || a.value != b.value) return 0;   //@ differ
      size++;
      todo.push(new TreeNode[] {a.right, b.right});
      todo.push(new TreeNode[] {a.left, b.left});
    }
    return size;                                         //@ same
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<TreeNode*> listed(TreeNode* top) {
  vector<TreeNode*> nodes = {top};
  for (size_t i = 0; i < nodes.size(); i++) {
    for (TreeNode* child : {nodes[i]->left, nodes[i]->right}) {
      if (child) nodes.push_back(child);
    }
  }
  return nodes;
}

int sizeIfSame(TreeNode* top, TreeNode* other) {
  vector<pair<TreeNode*, TreeNode*>> todo = {{top, other}};
  int size = 0;
  while (!todo.empty()) {
    auto [a, b] = todo.back();
    todo.pop_back();
    if (!a && !b) continue;
    if (!a || !b || a->value != b->value) return 0;      //@ differ
    size++;
    todo.push_back({a->right, b->right});
    todo.push_back({a->left, b->left});
  }
  return size;                                           //@ same
}

int largestSharedSection(TreeNode* first, TreeNode* second) {
  int best = 0;                                          //@ begin
  vector<TreeNode*> others = listed(second);             //@ begin
  for (TreeNode* a : listed(first)) {
    for (TreeNode* b : others) {
      int size = sizeIfSame(a, b);
      if (size > best) best = size;                      //@ best
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'sort-by-height',
      name: 'Sort the sections, height by height',
      time: 'O((n + m) log(n + m))', space: 'O(n + m)', growth: false,
      cost: 'Each message is in one row and is sorted there once. For 100,000 messages that is about 1.7 million comparisons of three numbers.',
      idea: [
        'The height of a section is the longest call in it. Sections of different height are never the same, so sort all messages of both menus into rows by height.',
        'Begin with height 1, where the call ends. Sort this row: equal sections lie side by side then, and each kind gets a number. In the next row a section is described by its message and the numbers behind key 1 and key 2, which are known from the rows before. Sort by these three, and equal ones are neighbours again.',
        'Wherever neighbours from different menus are equal, a shared section is found.',
      ],
      right: 'In each row sections get the same number exactly if they are the same. For height 1 that is clear. Further up two sections are the same if the message is equal and both keys lead to the same sections, and the numbers from lower rows tell just that. Equal entries are neighbours after sorting, so no shared kind is overlooked.',
      use: 'When you want no hash map, or when the sections are needed in order of height anyway.',
      views: { first: { type: 'tree', label: 'first menu, below: number of the section' }, second: { type: 'tree', label: 'second menu' }, row: { type: 'grid', look: 'table', label: 'this height, sorted' } },
      *steps({ first, second }) {
        const menus = [first, second], kids = menus.map(kidsOf), high = [[], []], rows = [], notes = [{}, {}], sizes = [0], number = [[], []], done = [[], []]
        menus.forEach((cells, m) => backwards(cells).forEach((i) => { const h = 1 + Math.max(...kids[m][i].map((k) => (k === null ? 0 : high[m][k]))); high[m][i] = h; (rows[h - 1] ??= []).push([m, i]) }))
        let best = 0, most = null
        const top = ['plays', 'key 1', 'key 2', 'menu', 'number']
        const draw = (at, say, table, tone = [{}, {}], good = []) => ({ at, say, vars: { best }, first: { cells: first, notes: { ...notes[0] }, tone: tone[0] }, second: { cells: second, notes: { ...notes[1] }, tone: tone[1] }, row: { top, rows: table, tone: { good } } })
        yield draw('height', `Sort the messages into rows: how long can a call still be from here? The longest one has ${rows.length}.`, [['', '', '', '', '']])
        for (const [r, row] of rows.entries()) {
          const key = ([m, i]) => [menus[m][i], ...kids[m][i].map((k) => (k === null ? 0 : number[m][k]))], from = sizes.length
          row.sort((a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || a[0] - b[0] })
          const before = best, shared = []
          let lead = null
          for (const entry of row) {
            const k = key(entry)
            if (!lead || k.join() !== key(lead).join()) { lead = entry; sizes.push(1 + [k[1], k[2]].reduce((s, x) => s + sizes[x], 0)) }
            number[entry[0]][entry[1]] = sizes.length - 1; notes[entry[0]][entry[1]] = `#${sizes.length - 1}`
            if (entry[0] !== lead[0]) { if (!shared.includes(sizes.length - 1)) shared.push(sizes.length - 1); if (sizes.at(-1) > best) { best = sizes.at(-1); most = [lead, entry] } }
          }
          const inBoth = (m, i) => shared.includes(number[m][i]), tone = [0, 1].map((m) => ({ good: row.filter(([x, i]) => x === m && inBoth(x, i)).map(([, i]) => i), now: row.filter(([x, i]) => x === m && !inBoth(x, i)).map(([, i]) => i), kept: [...done[m]] }))
          const kinds = sizes.length - from, names = and(shared.map((n) => `#${n}`))
          yield draw(['sort', 'new', ...(best > before ? ['best'] : [])], `Height ${r + 1}: ${kinds} ${kinds === 1 ? 'kind of section' : 'kinds of sections'}. ${shared.length ? `${names} ${shared.length === 1 ? 'is' : 'are'} in both menus, ${shared.length === 1 ? 'with' : 'the largest with'} ${messages(Math.max(...shared.map((n) => sizes[n])))}.` : 'No two neighbours from different menus are equal.'}`, row.map((e) => [...key(e), e[0] ? '2nd' : '1st', `#${number[e[0]][e[1]]}`]), tone, row.flatMap((e, x) => (inBoth(...e) ? range(0, 5).map((c) => [x, c]) : [])))
          row.forEach(([m, i]) => done[m].push(i))
        }
        const last = draw('end', best ? `The largest section that is in both menus has ${messages(best)}.` : 'No row had a section from both menus.', [['', '', '', '', '']], [0, 1].map((m) => ({ good: most ? whole(kids[m], most[m][1]) : [] })))
        yield last
        return best
      },
      code: {
        python: `
def largest_shared_section(first, second):
    rows, height, number, menu = [], {None: 0}, {None: 0}, {}
    for top in (first, second):
        nodes = [top]
        for node in nodes:
            nodes += [child for child in (node.left, node.right) if child]
        for node in reversed(nodes):
            menu[node] = top
            height[node] = 1 + max(height[node.left], height[node.right])   #@ height
            if height[node] > len(rows):
                rows.append([])
            rows[height[node] - 1].append(node)                     #@ height

    def key(node):
        return node.value, number[node.left], number[node.right]

    sizes, best = [0], 0
    for row in rows:
        row.sort(key=key)                                           #@ sort
        lead = None
        for node in row:
            if not lead or key(node) != key(lead):
                lead = node                                         #@ new
                sizes.append(1 + sizes[number[node.left]] + sizes[number[node.right]])   #@ new
            number[node] = len(sizes) - 1
            if menu[node] is not menu[lead]:
                best = max(best, sizes[-1])                         #@ best
    return best                                                     #@ end
`,
        js: `
function largestSharedSection(first, second) {
  const rows = [], height = new Map([[null, 0]]), number = new Map([[null, 0]]);
  const menu = new Map();
  for (const top of [first, second]) {
    const nodes = [top];
    for (const node of nodes) {
      for (const child of [node.left, node.right]) if (child) nodes.push(child);
    }
    for (const node of nodes.reverse()) {
      menu.set(node, top);
      const h = 1 + Math.max(height.get(node.left), height.get(node.right));   //@ height
      height.set(node, h);                                          //@ height
      if (h > rows.length) rows.push([]);
      rows[h - 1].push(node);                                       //@ height
    }
  }

  const order = (a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2];
  const sizes = [0];
  let best = 0;
  for (const row of rows) {
    const entries = row.map((node) => (
      { node, key: [node.value, number.get(node.left), number.get(node.right)] }
    ));
    entries.sort(order);                                            //@ sort
    let lead = null;
    for (const entry of entries) {
      if (!lead || order(lead, entry) !== 0) {
        lead = entry;                                               //@ new
        sizes.push(1 + sizes[entry.key[1]] + sizes[entry.key[2]]);  //@ new
      }
      number.set(entry.node, sizes.length - 1);
      if (menu.get(entry.node) !== menu.get(lead.node)) {
        best = Math.max(best, sizes[sizes.length - 1]);             //@ best
      }
    }
  }
  return best;                                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestSharedSection(TreeNode first, TreeNode second) {
    List<List<TreeNode>> rows = new ArrayList<>();
    Map<TreeNode, Integer> height = new HashMap<>(), number = new HashMap<>();
    Map<TreeNode, TreeNode> menu = new HashMap<>();
    height.put(null, 0);
    number.put(null, 0);
    for (TreeNode top : new TreeNode[] {first, second}) {
      List<TreeNode> nodes = new ArrayList<>(List.of(top));
      for (int i = 0; i < nodes.size(); i++) {
        TreeNode node = nodes.get(i);
        if (node.left != null) nodes.add(node.left);
        if (node.right != null) nodes.add(node.right);
      }
      for (int i = nodes.size() - 1; i >= 0; i--) {
        TreeNode node = nodes.get(i);
        menu.put(node, top);
        int h = 1 + Math.max(height.get(node.left), height.get(node.right));   //@ height
        height.put(node, h);                                        //@ height
        if (h > rows.size()) rows.add(new ArrayList<>());
        rows.get(h - 1).add(node);                                  //@ height
      }
    }

    Comparator<TreeNode> order = Comparator.comparingInt((TreeNode node) -> node.value)
        .thenComparingInt(node -> number.get(node.left))
        .thenComparingInt(node -> number.get(node.right));
    List<Integer> sizes = new ArrayList<>(List.of(0));
    int best = 0;
    for (List<TreeNode> row : rows) {
      row.sort(order);                                              //@ sort
      TreeNode lead = null;
      for (TreeNode node : row) {
        if (lead == null || order.compare(lead, node) != 0) {
          lead = node;                                              //@ new
          int left = number.get(node.left), right = number.get(node.right);   //@ new
          sizes.add(1 + sizes.get(left) + sizes.get(right));        //@ new
        }
        number.put(node, sizes.size() - 1);
        if (menu.get(node) != menu.get(lead)) {
          best = Math.max(best, sizes.get(sizes.size() - 1));       //@ best
        }
      }
    }
    return best;                                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

int largestSharedSection(TreeNode* first, TreeNode* second) {
  vector<vector<TreeNode*>> rows;
  unordered_map<TreeNode*, int> height = {{nullptr, 0}}, number = {{nullptr, 0}};
  unordered_map<TreeNode*, TreeNode*> menu;
  for (TreeNode* top : {first, second}) {
    vector<TreeNode*> nodes = {top};
    for (size_t i = 0; i < nodes.size(); i++) {
      for (TreeNode* child : {nodes[i]->left, nodes[i]->right}) {
        if (child) nodes.push_back(child);
      }
    }
    for (int i = (int)nodes.size() - 1; i >= 0; i--) {
      TreeNode* node = nodes[i];
      menu[node] = top;
      int h = 1 + max(height[node->left], height[node->right]);     //@ height
      height[node] = h;                                             //@ height
      if (h > (int)rows.size()) rows.push_back({});
      rows[h - 1].push_back(node);                                  //@ height
    }
  }

  using Entry = pair<array<int, 3>, TreeNode*>;
  vector<int> sizes = {0};
  int best = 0;
  for (auto& row : rows) {
    vector<Entry> entries;
    for (TreeNode* node : row) {
      entries.push_back({{node->value, number[node->left], number[node->right]}, node});
    }
    stable_sort(entries.begin(), entries.end(),                     //@ sort
                [](const Entry& a, const Entry& b) { return a.first < b.first; });
    Entry lead = {{0, 0, 0}, nullptr};
    for (auto& entry : entries) {
      if (entry.first != lead.first) {
        lead = entry;                                               //@ new
        sizes.push_back(1 + sizes[entry.first[1]] + sizes[entry.first[2]]);   //@ new
      }
      number[entry.second] = (int)sizes.size() - 1;
      if (menu[entry.second] != menu[lead.second]) best = max(best, sizes.back());   //@ best
    }
  }
  return best;                                                      //@ end
}
`,
      },
    },
    {
      id: 'one-map-for-both',
      name: 'Number the sections with one map for both menus',
      time: 'O(n + m)', space: 'O(n + m)', growth: false,
      cost: 'Each message makes one key of three numbers and asks the map once. For two menus of 50,000 messages that is 100,000 questions. C++ has no ready hash for three numbers, its sorted map needs about 17 steps for each.',
      idea: [
        'Give each kind of section a number: the first kind gets 1, the next new one 2, and so on. A key that leads nowhere counts as 0. A section is then described by three numbers: its message, the number behind key 1 and the number behind key 2. A map tells whether these three were there before.',
        'To know both numbers in time, begin at the ends. Write the messages down level by level and read this list backwards: everything that follows after a message stands behind it in the list. So no function has to call itself.',
        'Go through the first menu, then through the second one **with the same map**. Say the first menu used the numbers up to K. If a section of the second menu gets a number up to K, it is in both.',
      ],
      right: 'Two sections are the same exactly if they have the same number: the three numbers in the key agree exactly if the message and both parts behind the keys agree. The map only grows, so a number up to K was given out in the first menu, and a section with a larger one never came up there. Each section of the second menu is asked, so the largest shared one is among them.',
      use: 'The one to remember. It also compares many trees at once, or finds equal parts of formulas and programs.',
      views: { first: { type: 'tree', label: 'first menu, below: number of the section' }, second: { type: 'tree', label: 'second menu' }, numbers: { type: 'map', label: 'message, key 1, key 2: number' } },
      *steps({ first, second }) {
        const menus = [first, second], kids = menus.map(kidsOf), number = [[], []], notes = [{}, {}], numbers = new Map(), sizes = [0], tones = [{}, {}]
        let known = 0, best = 0, most = []
        const draw = (at, say, vars, mark) => ({ at, say, vars, first: { cells: first, notes: { ...notes[0] }, tone: tones[0] }, second: { cells: second, notes: { ...notes[1] }, tone: tones[1] }, numbers: { pairs: [...numbers].map(([k, n]) => [k, `#${n}`]), tone: mark ?? {} } })
        yield draw('begin', 'The map is empty. A key that leads nowhere has number 0.', { best })
        for (const m of [0, 1]) {
          for (const i of backwards(menus[m])) {
            const [l, r] = kids[m][i].map((k) => (k === null ? 0 : number[m][k])), key = `${menus[m][i]} ${l} ${r}`, fresh = !numbers.has(key)
            if (fresh) { numbers.set(key, sizes.length); sizes.push(1 + sizes[l] + sizes[r]) }
            const n = numbers.get(key), size = sizes[n], shared = n <= known, better = shared && size > best
            number[m][i] = n; notes[m][i] = `#${n}`
            const behind = l || r ? `The ${menus[m][i]} with ${l ? `#${l}` : 'nothing'} and ${r ? `#${r}` : 'nothing'} behind its keys` : `The ${menus[m][i]} ends the call.`
            if (better) { best = size; most = [n] }
            tones[m] = { [shared ? 'good' : 'now']: [i], pair: kids[m][i].filter((k) => k !== null) }
            if (m) tones[0] = shared ? { good: number[0].map((x, p) => (x === n ? p : -1)).filter((p) => p >= 0) } : {}
            const end = fresh ? `is new and gets #${n}.` : !m ? `is #${n} again.` : shared ? `is #${n}, and the first menu has it too: ${messages(size)}.` : `is #${n} again, but not in the first menu.`
            yield draw(['key', ...(fresh ? ['new'] : []), ...(better ? ['best'] : [])], `${behind}${l || r ? ' ' : ' It '}${end}`, { best, ...(m ? { known } : {}) }, { [shared ? 'good' : 'now']: [key] })
          }
          if (!m) { known = numbers.size; tones[0] = {}; yield draw('switch', `The first menu is done with the numbers up to ${known}. Keep the map for the second menu: whatever gets a number up to ${known} there is in both.`, { best, known }) }
        }
        tones[0] = { good: [] }; tones[1] = { good: [] }
        for (const m of [0, 1]) tones[m] = { good: [...new Set(number[m].flatMap((n, i) => (most.includes(n) ? whole(kids[m], i) : [])))] }
        yield draw('end', best ? `The largest section with a number from the first menu has ${messages(best)}.` : `No section of the second menu got a number up to ${known}. Nothing is shared.`, { best })
        return best
      },
      code: {
        python: `
def largest_shared_section(first, second):
    numbers, sizes = {}, [0]                                        #@ begin
    number = {None: 0}                                              #@ begin
    known = best = 0
    for top in (first, second):
        nodes = [top]
        for node in nodes:
            nodes += [child for child in (node.left, node.right) if child]
        for node in reversed(nodes):
            left, right = number[node.left], number[node.right]
            key = (node.value, left, right)                         #@ key
            if key not in numbers:
                numbers[key] = len(sizes)                           #@ new
                sizes.append(1 + sizes[left] + sizes[right])        #@ new
            number[node] = numbers[key]
            if number[node] <= known and sizes[number[node]] > best:
                best = sizes[number[node]]                          #@ best
        known = len(numbers)                                        #@ switch
    return best                                                     #@ end
`,
        js: `
function largestSharedSection(first, second) {
  const numbers = new Map(), sizes = [0];                           //@ begin
  const number = new Map([[null, 0]]);                              //@ begin
  let known = 0, best = 0;
  for (const top of [first, second]) {
    const nodes = [top];
    for (const node of nodes) {
      for (const child of [node.left, node.right]) if (child) nodes.push(child);
    }
    for (const node of nodes.reverse()) {
      const left = number.get(node.left), right = number.get(node.right);
      const key = \`\${node.value} \${left} \${right}\`;                  //@ key
      if (!numbers.has(key)) {
        numbers.set(key, sizes.length);                             //@ new
        sizes.push(1 + sizes[left] + sizes[right]);                 //@ new
      }
      const own = numbers.get(key);
      number.set(node, own);
      if (own <= known && sizes[own] > best) best = sizes[own];     //@ best
    }
    known = numbers.size;                                           //@ switch
  }
  return best;                                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestSharedSection(TreeNode first, TreeNode second) {
    Map<List<Integer>, Integer> numbers = new HashMap<>();          //@ begin
    List<Integer> sizes = new ArrayList<>(List.of(0));              //@ begin
    Map<TreeNode, Integer> number = new HashMap<>();                //@ begin
    number.put(null, 0);                                            //@ begin
    int known = 0, best = 0;
    for (TreeNode top : new TreeNode[] {first, second}) {
      List<TreeNode> nodes = new ArrayList<>(List.of(top));
      for (int i = 0; i < nodes.size(); i++) {
        TreeNode node = nodes.get(i);
        if (node.left != null) nodes.add(node.left);
        if (node.right != null) nodes.add(node.right);
      }
      for (int i = nodes.size() - 1; i >= 0; i--) {
        TreeNode node = nodes.get(i);
        int left = number.get(node.left), right = number.get(node.right);
        List<Integer> key = List.of(node.value, left, right);       //@ key
        if (!numbers.containsKey(key)) {
          numbers.put(key, sizes.size());                           //@ new
          sizes.add(1 + sizes.get(left) + sizes.get(right));        //@ new
        }
        int own = numbers.get(key);
        number.put(node, own);
        if (own <= known && sizes.get(own) > best) best = sizes.get(own);   //@ best
      }
      known = numbers.size();                                       //@ switch
    }
    return best;                                                    //@ end
  }
}
`,
        cpp: `
#include <array>
#include <map>
#include <unordered_map>
#include <vector>
using namespace std;

int largestSharedSection(TreeNode* first, TreeNode* second) {
  map<array<int, 3>, int> numbers;                                  //@ begin
  vector<int> sizes = {0};                                          //@ begin
  unordered_map<TreeNode*, int> number = {{nullptr, 0}};            //@ begin
  int known = 0, best = 0;
  for (TreeNode* top : {first, second}) {
    vector<TreeNode*> nodes = {top};
    for (size_t i = 0; i < nodes.size(); i++) {
      for (TreeNode* child : {nodes[i]->left, nodes[i]->right}) {
        if (child) nodes.push_back(child);
      }
    }
    for (int i = (int)nodes.size() - 1; i >= 0; i--) {
      TreeNode* node = nodes[i];
      int left = number[node->left], right = number[node->right];
      array<int, 3> key = {node->value, left, right};               //@ key
      if (!numbers.count(key)) {
        numbers[key] = sizes.size();                                //@ new
        sizes.push_back(1 + sizes[left] + sizes[right]);            //@ new
      }
      int own = numbers[key];
      number[node] = own;
      if (own <= known && sizes[own] > best) best = sizes[own];     //@ best
    }
    known = numbers.size();                                         //@ switch
  }
  return best;                                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only the top message and the size',
      js: `
function largestSharedSection(first, second) {
  const sections = (top) => {
    const nodes = [top], size = new Map([[null, 0]]), out = new Map();
    for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
    for (const node of nodes.reverse()) {
      size.set(node, 1 + size.get(node.left) + size.get(node.right));
      out.set(node.value + ' ' + size.get(node), size.get(node));
    }
    return out;
  };
  const other = sections(second);
  let best = 0;
  for (const [key, size] of sections(first)) if (other.has(key)) best = Math.max(best, size);
  return best;
}
`,
    },
    ...[
      ['Takes key 1 and key 2 for the same', "[node.value, ...[left, right].sort((a, b) => a - b)].join(' ')"],
      ['Leaves out the keys that lead nowhere', "[node.value, left, right].filter((x) => x !== 0).join(' ')"],
      ['Writes the three numbers without a gap', "'' + node.value + left + right"],
    ].map(([name, key]) => ({
      name,
      js: `
function largestSharedSection(first, second) {
  const numbers = new Map(), sizes = [0], number = new Map([[null, 0]]);
  let known = 0, best = 0;
  for (const top of [first, second]) {
    const nodes = [top];
    for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
    for (const node of nodes.reverse()) {
      const left = number.get(node.left), right = number.get(node.right);
      const key = ${key};
      if (!numbers.has(key)) { numbers.set(key, sizes.length); sizes.push(1 + sizes[left] + sizes[right]); }
      number.set(node, numbers.get(key));
      if (numbers.get(key) <= known) best = Math.max(best, sizes[numbers.get(key)]);
    }
    known = numbers.size;
  }
  return best;
}
`,
    })),
    {
      name: 'Begins the numbers anew for the second menu',
      js: `
function largestSharedSection(first, second) {
  const sections = (top) => {
    const nodes = [top], numbers = new Map(), sizes = [0], number = new Map([[null, 0]]);
    for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
    for (const node of nodes.reverse()) {
      const left = number.get(node.left), right = number.get(node.right), key = [node.value, left, right].join(' ');
      if (!numbers.has(key)) { numbers.set(key, sizes.length); sizes.push(1 + sizes[left] + sizes[right]); }
      number.set(node, numbers.get(key));
    }
    return sizes;
  };
  const a = sections(first), b = sections(second);
  let best = 0;
  for (let n = 1; n < Math.min(a.length, b.length); n++) best = Math.max(best, b[n]);
  return best;
}
`,
    },
    {
      name: 'Is content with two in one menu',
      why: 'By chance the twins in one menu are hardly ever larger than what both menus share. Two tests are made for this.',
      js: `
function largestSharedSection(first, second) {
  const numbers = new Map(), sizes = [0], number = new Map([[null, 0]]);
  let best = 0;
  for (const top of [first, second]) {
    const nodes = [top];
    for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
    for (const node of nodes.reverse()) {
      const left = number.get(node.left), right = number.get(node.right), key = [node.value, left, right].join(' ');
      if (numbers.has(key)) best = Math.max(best, sizes[numbers.get(key)]);
      else { numbers.set(key, sizes.length); sizes.push(1 + sizes[left] + sizes[right]); }
      number.set(node, numbers.get(key));
    }
  }
  return best;
}
`,
    },
    {
      name: 'Tries only the first place with the same message',
      js: `
function largestSharedSection(first, second) {
  const numbers = new Map(), sizes = [0], number = new Map([[null, 0]]), lists = [];
  for (const top of [first, second]) {
    const nodes = [top];
    for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
    lists.push(nodes);
    for (const node of [...nodes].reverse()) {
      const left = number.get(node.left), right = number.get(node.right), key = [node.value, left, right].join(' ');
      if (!numbers.has(key)) { numbers.set(key, sizes.length); sizes.push(1 + sizes[left] + sizes[right]); }
      number.set(node, numbers.get(key));
    }
  }
  const place = new Map();
  for (const node of lists[1]) if (!place.has(node.value)) place.set(node.value, node);
  let best = 0;
  for (const node of lists[0]) if (number.get(place.get(node.value)) === number.get(node)) best = Math.max(best, sizes[number.get(node)]);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'A new map for the second menu', text: 'The numbers only mean something inside one map. If the second menu begins with an empty one, its first section gets number 1 as well, whatever it plays. Use one map from the first message to the last.', wrong: 'Begins the numbers anew for the second menu', shows: { first: [5, 3], second: [8, 4] } },
    { title: 'Counting twins of the same menu', text: 'If you report every section that was in the map before, you also find those that come twice in one menu. Remember how many numbers the first menu has used, and ask only in the second one.', wrong: 'Is content with two in one menu', shows: { first: [9, 6, 6, 1, null, 1], second: [3, 1] } },
    { title: 'Leaving out the empty keys', text: 'A message with the same follower on key 1 or on key 2 makes two different menus. Put the 0 for a key that leads nowhere into the description too.', wrong: 'Leaves out the keys that lead nowhere', shows: { first: [8, null, 4], second: [8, 4] } },
    { title: 'Gluing the numbers together', text: 'As a text without gaps 1, 20, 0 and 12, 0, 0 are both 1200. Then a single message counts as the same as a long section. Put a space between the numbers, or use a key that keeps them apart.' },
    { title: 'Calling yourself for each message', text: 'With 50,000 messages in one line a recursive function has 50,000 open calls. Python stops at 1,000, the others some time later. The list level by level, read backwards, does the same work without any open call.' },
  ],
  questions: [
    { q: 'Why does reading the list backwards work?', a: 'The list is made level by level: a message goes in first, those behind its keys are added at the end. So every message stands before all that follow after it. Read from the back, the followers come first, and their numbers are ready when they are needed.' },
    { q: 'Could I write each section down as a text and compare the texts?', a: 'It gives the right answer, but each text contains all shorter ones again. In one line of 50,000 messages the texts have more than a billion numbers together. The number of a section replaces its whole text, that is the point of it.' },
    { q: 'How do I return the section itself?', a: 'Keep the node together with the best size. Each time a larger shared section turns up in the second menu, remember the message at its top. From there on both menus are the same.' },
    { q: 'What if there are ten menus instead of two?', a: 'Keep one map for all of them. For each number note in how many menus it was seen so far, and count a menu only once. Whatever reaches ten is in all of them.' },
    { q: 'Is there a way without a map and without sorting?', a: 'You can calculate a fingerprint for each section from its message and the two fingerprints behind it, for example a remainder of a large prime. That needs no table of kinds, but two different sections can get the same fingerprint by bad luck.' },
  ],
  related: ['same-parts-in-a-tree', 'is-one-tree-part-of-another', 'are-two-trees-the-same'],
}
