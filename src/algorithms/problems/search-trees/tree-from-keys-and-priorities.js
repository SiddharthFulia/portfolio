// The tree with the highest count on top of every part: its root and the children of each place
const treeOf = (counts) => {
  const kids = counts.map(() => [null, null]), edge = []
  for (let i = 0; i < counts.length; i++) {
    let last = null
    while (edge.length && counts[edge.at(-1)] < counts[i]) last = edge.pop()
    kids[i][0] = last
    if (edge.length) kids[edge.at(-1)][1] = i
    edge.push(i)
  }
  return { kids, root: edge[0] ?? null }
}
const listOf = (cells, kids, root) => {
  const out = [], line = root === null ? [] : [root]
  for (const i of line) { if (i === null) { out.push(null); continue } out.push(cells[i]); line.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
const height = ({ counts }) => { const { kids, root } = treeOf(counts); let level = root === null ? [] : [root], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// Different counts for which top(lo, hi) is the highest place of each part
const countsFor = (n, top) => {
  const counts = new Array(n), waiting = [[0, n - 1]]
  let next = n
  for (const [lo, hi] of waiting) {
    if (lo > hi) continue
    const middle = top(lo, hi)
    counts[middle] = next--
    waiting.push([lo, middle - 1], [middle + 1, hi])
  }
  return counts
}
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const below = (kids, i) => (i === null ? [] : [i, ...below(kids, kids[i][0]), ...below(kids, kids[i][1])])
const notes = (counts, list) => Object.fromEntries(list.map((i) => [i, counts[i]]))
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 490,
  title: 'Search tree with the busiest rooms on top',
  known: ['treap', 'Cartesian tree'],
  also: ['build a treap from keys and priorities', 'Cartesian tree from an array', 'maximum binary tree'],
  level: 'medium',
  sections: ['binary-trees'],
  tags: ['tree', 'monotonic stack', 'recursion', 'sorting'],
  topics: ['bst', 'stacks', 'balanced-trees'],
  about: 'Every room has a door number and a count of visits. Build the one search tree in which more visited rooms always hang higher.',

  task: [
    'A caretaker looks up the rooms of a long corridor in a search tree: smaller door numbers hang on the left, larger ones on the right. Rooms that are visited often should be found quickly. So no room may hang below one with fewer visits.',
    'You get the door numbers `doors` in rising order and for each of them the number of visits in `counts`. All counts are different.',
    'Build the tree and return its root. The nodes hold the door numbers. There is exactly one tree that keeps both rules. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'busiestOnTop',
    takes: {
      doors: { type: 'int[]', label: 'Door numbers, rising', min: 1, max: 1000000000, least: 0, upTo: 50000, most: 10 },
      counts: { type: 'int[]', label: 'Visits of each room', min: 0, max: 1000000000, least: 0, upTo: 50000, most: 10 },
    },
    gives: 'tree',
    valid({ doors, counts }) {
      if (doors.length !== counts.length) return 'Every door needs one count.'
      if (doors.some((x, i) => i && x <= doors[i - 1])) return 'The door numbers have to rise.'
      if (new Set(counts).size < counts.length) return 'All counts have to be different.'
    },
  },
  examples: [
    { in: { doors: [12, 18, 25, 31, 40, 47, 56, 63], counts: [30, 52, 17, 64, 8, 90, 41, 23] }, out: [47, 31, 56, 18, 40, null, 63, 12, 25], why: 'Room 47 has 90 visits, the most of all, so it is the root. Of the smaller doors 31 is the busiest, of the larger ones 56. They come next.' },
    { in: { doors: [5, 9, 14], counts: [3, 2, 1] }, out: [5, null, 9, null, 14], why: 'The busiest room has the smallest door number. All others are on its right, and there it goes on like this.' },
    { in: { doors: [2, 6, 7], counts: [1, 3, 2] }, out: [6, 2, 7], why: '6 is on top, one room is on each side.' },
  ],
  limits: [
    { is: '0 to 50,000 rooms', so: 'Looking for the busiest room of every part again and again can take over 20 million steps.' },
    { is: 'The tree gets at most 500 levels', so: 'If the counts lie badly, the tree is one long branch. Up to this depth a recursion is safe.', met: (input) => height(input) === 500 },
    { is: 'Door numbers from 1 and counts from 0 to 1,000,000,000', so: 'No two counts are equal, so it is always clear which of two rooms hangs higher.' },
  ],
  hints: [
    'Which room has to be the root? There is no choice. And which rooms are then on its left?',
    'Each side is the same task again, for a shorter stretch of the corridor.',
    'Now go along the corridor and add one room after the other. A new room has the largest door number so far. At which edge of the tree must it be, and which rooms have to go below it?',
  ],
  asks: {
    views: { visits: { type: 'row', label: 'visits of each room along the corridor', bars: true, index: false }, rooms: { type: 'row', label: 'their door numbers', index: false }, tree: { type: 'tree', label: 'door numbers, below them the visits' } },
    *steps({ doors, counts }) {
      const { kids, root } = treeOf(counts), n = doors.length, empty = doors.map(() => [null, null]), [l, r] = kids[root], top = doors.map((_, i) => (i === root ? kids[i] : [null, null]))
      const all = notes(counts, upTo(n)), leaf = upTo(n).reduce((a, i) => (counts[i] < counts[a] ? i : a), 0)
      yield { say: `Along the corridor lie the rooms ${and(doors)}. Each bar shows how often one of them is visited.`, visits: { cells: counts, tone: {} }, rooms: { cells: doors, tone: {} }, tree: { cells: [], kids: [] } }
      yield { say: `Room ${doors[root]} has the most visits. So it has to be on top, where one look is enough to find it.`, visits: { cells: counts, tone: { now: [root] } }, rooms: { cells: doors, tone: { now: [root] } }, tree: { cells: doors, kids: empty, root, notes: all, tone: { now: [root] } } }
      yield { say: `Smaller doors belong on the left, larger ones on the right. On each side the busiest room is next: ${doors[l]} and ${doors[r]}.`, visits: { cells: counts, tone: { now: [l, r], kept: [root] }, span: { left: [0, root - 1, 'pair'], right: [root + 1, n - 1, 'good'] } }, rooms: { cells: doors, tone: { now: [l, r], kept: [root] } }, tree: { cells: doors, kids: top, root, notes: all, tone: { now: [l, r], kept: [root] } } }
      yield { say: 'It goes on like this until all rooms hang in the tree. This is the only tree that keeps both rules.', visits: { cells: counts, tone: { good: upTo(n) } }, rooms: { cells: doors, tone: { good: upTo(n) } }, tree: { cells: doors, kids, root, notes: all, tone: { good: upTo(n) } } }
      yield { say: `Read across, the doors still rise. Read down, the visits fall. So nothing can hang below ${doors[leaf]}, the room with the fewest visits.`, visits: { cells: counts, tone: { now: [leaf] } }, rooms: { cells: doors, tone: { now: [leaf] } }, tree: { cells: doors, kids, root, notes: all, tone: { now: [leaf] } } }
    },
  },
  cases: [
    { name: 'No rooms', in: { doors: [], counts: [] } },
    { name: 'One room', in: { doors: [7], counts: [0] } },
    { name: 'Visits rise along the corridor', in: { doors: [1, 2, 3, 4, 5], counts: [10, 20, 30, 40, 50] } },
    { name: 'Visits fall along the corridor', in: { doors: [1, 2, 3, 4, 5], counts: [50, 40, 30, 20, 10] } },
    { name: 'The quietest room in the middle', in: { doors: [3, 6, 9, 12, 15], counts: [80, 40, 5, 30, 70] } },
    { name: 'A busy room after three quieter ones', in: { doors: [10, 20, 30, 40, 50, 60], counts: [99, 50, 40, 30, 70, 10] } },
    { name: 'High and low in turns', in: { doors: [1, 3, 5, 7, 9, 11, 13], counts: [6, 60, 5, 50, 4, 40, 3] } },
    { name: 'Smallest and largest numbers', in: { doors: [1, 1000000000], counts: [1000000000, 0] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 10)) {
    const wide = n > 100 ? 9000 : 9
    let x = 0
    return { doors: r.list(n, () => { x += r.int(1, wide); return x }), counts: r.shuffle(r.list(n, (i) => i * wide + r.int(0, wide - 1))) }
  },
  // Up to 484 rooms at the end of the corridor hang below each other, the rest makes 16 levels below them
  worst(n) {
    const long = Math.min(484, n >> 3)
    return { doors: Array.from({ length: n }, (_, i) => 2 * i + 1), counts: countsFor(n, (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)) }
  },

  approaches: [
    {
      id: 'busiest-of-each-part',
      name: 'Look for the busiest room of each part',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'For every node its whole stretch of the corridor is searched. So a room is looked at once for each room above it, and there can be h of them.',
      idea: [
        'Search the corridor for the room with the most visits. That is the root.',
        'All rooms before it form the left side, all rooms behind it the right side. Do the same with each of these two stretches.',
        'An empty stretch gives no node.',
      ],
      right: 'The root may not hang below anybody, so only the busiest room can be the root. Then the door numbers decide who goes left and who goes right. In each part the same reasoning holds, so there is no choice anywhere, and the tree that comes out is the only one.',
      use: 'As the first version. It follows the two rules word for word, and with counts that are well mixed it is quick enough.',
      views: { visits: { type: 'row', label: 'visits, the current stretch in the band', bars: true, index: false }, tree: { type: 'tree', label: 'tree so far, below a door its visits' } },
      *steps({ doors, counts }) {
        const n = doors.length, kids = doors.map(() => [null, null]), done = []
        let root = null
        const waiting = n ? [[0, n - 1, null, 0]] : []
        while (waiting.length) {
          const [lo, hi, above, side] = waiting.pop()
          let top = lo
          for (let i = lo; i <= hi; i++) if (counts[i] > counts[top]) top = i
          if (above === null) root = top; else kids[above][side] = top
          if (top < hi) waiting.push([top + 1, hi, top, 1])
          if (lo < top) waiting.push([lo, top - 1, top, 0])
          const where = above === null ? 'It is the root' : `It hangs on the ${side ? 'right' : 'left'} of ${doors[above]}`
          yield { at: lo === hi ? 'node' : ['look', 'node', 'sides'], say: lo === hi ? `Room ${doors[lo]} is alone in its part. ${where}.` : `${above === null ? 'All rooms' : `Rooms ${doors[lo]} to ${doors[hi]}`}: the most visits has ${doors[top]}, with ${counts[top]}. ${where}.`, vars: { first: lo, last: hi, top }, visits: { cells: counts, tone: { kept: [...done], now: [top] }, span: { part: [lo, hi, 'pair'] } }, tree: { cells: doors, kids: kids.map((k) => [...k]), root, notes: notes(counts, upTo(n)), tone: { kept: [...done], now: [top] } } }
          done.push(top)
        }
        yield { at: 'done', say: n ? 'All parts are empty now. The tree is finished.' : 'There are no rooms, so the tree is empty.', visits: { cells: counts, tone: { good: done } }, tree: { cells: doors, kids, root, notes: notes(counts, done), tone: { good: done } } }
        return listOf(doors, kids, root)
      },
      code: {
        python: `
def busiest_on_top(doors, counts):
    def build(first, last):
        if first > last:
            return None
        top = first
        for i in range(first + 1, last + 1):
            if counts[i] > counts[top]:          #@ look
                top = i                          #@ look
        node = TreeNode(doors[top])              #@ node
        node.left = build(first, top - 1)        #@ sides
        node.right = build(top + 1, last)        #@ sides
        return node

    return build(0, len(doors) - 1)              #@ done
`,
        js: `
function busiestOnTop(doors, counts) {
  function build(first, last) {
    if (first > last) return null;
    let top = first;
    for (let i = first + 1; i <= last; i++) {
      if (counts[i] > counts[top]) top = i;      //@ look
    }
    const node = new TreeNode(doors[top]);       //@ node
    node.left = build(first, top - 1);           //@ sides
    node.right = build(top + 1, last);           //@ sides
    return node;
  }
  return build(0, doors.length - 1);             //@ done
}
`,
        java: `
class Solution {
  static TreeNode busiestOnTop(int[] doors, int[] counts) {
    return build(doors, counts, 0, doors.length - 1);   //@ done
  }

  static TreeNode build(int[] doors, int[] counts, int first, int last) {
    if (first > last) return null;
    int top = first;
    for (int i = first + 1; i <= last; i++) {
      if (counts[i] > counts[top]) top = i;      //@ look
    }
    TreeNode node = new TreeNode(doors[top]);    //@ node
    node.left = build(doors, counts, first, top - 1);   //@ sides
    node.right = build(doors, counts, top + 1, last);   //@ sides
    return node;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* build(const vector<int>& doors, const vector<int>& counts, int first, int last) {
  if (first > last) return nullptr;
  int top = first;
  for (int i = first + 1; i <= last; i++) {
    if (counts[i] > counts[top]) top = i;        //@ look
  }
  TreeNode* node = new TreeNode(doors[top]);     //@ node
  node->left = build(doors, counts, first, top - 1);   //@ sides
  node->right = build(doors, counts, top + 1, last);   //@ sides
  return node;
}

TreeNode* busiestOnTop(const vector<int>& doors, const vector<int>& counts) {
  return build(doors, counts, 0, int(doors.size()) - 1);   //@ done
}
`,
      },
    },
    {
      id: 'insert-busiest-first',
      name: 'Insert the rooms one by one, the busiest first',
      time: 'O(n · h)', space: 'O(n)',
      cost: 'Sorting takes n · log n steps, and h is never less than log n. Then every room walks down from the root to its place, at most h steps.',
      idea: [
        'Sort the rooms by their visits, the busiest first.',
        'Insert them in this order into an ordinary search tree. Each one starts at the root, goes left or right by its door number and takes the first free place.',
        'The counts are not needed for that any more. They only say who comes when.',
      ],
      right: 'A room that is inserted always goes below rooms that are there already, and those are busier. So the rule for the visits holds by itself. The rule for the door numbers holds because each room turned the right way at every node.',
      use: 'To see what a priority means: how early somebody comes. It also works when the doors are given in any order.',
      views: { visits: { type: 'row', label: 'visits, the busiest first', bars: true, index: false }, tree: { type: 'tree', label: 'tree so far, below a door its visits' } },
      *steps({ doors, counts }) {
        const n = doors.length, kids = doors.map(() => [null, null]), order = upTo(n).sort((a, b) => counts[b] - counts[a]), root = order[0] ?? null, done = []
        const show = (tone, path = []) => ({ visits: { cells: counts, tone }, tree: { cells: doors, kids: kids.map((k) => [...k]), root, notes: notes(counts, upTo(n)), tone: { pair: path, now: tone.now ?? [], good: tone.good ?? [] } } })
        for (const i of order) {
          const path = [], turns = []
          let node = i === root ? null : root, side = 0
          while (node !== null) { path.push(node); side = doors[i] < doors[node] ? 0 : 1; turns.push(`${side ? 'right' : 'left'} at ${doors[node]}`); node = kids[node][side] }
          if (path.length) kids[path.at(-1)][side] = i
          yield { at: path.length ? ['next', 'down', side ? 'hang-right' : 'hang'] : ['next', 'root'], say: path.length ? `Next is ${doors[i]} with ${counts[i]} ${counts[i] === 1 ? 'visit' : 'visits'}. It goes ${and(turns)}. There is a free place.` : `${doors[i]} has the most visits, ${counts[i]}. It comes first and becomes the root.`, vars: { door: doors[i] }, ...show({ kept: [...done], now: [i] }, path) }
          done.push(i)
        }
        yield { at: 'done', say: n ? 'All rooms are in. Everyone hangs below rooms that came earlier, and those are busier.' : 'There are no rooms, so the tree is empty.', ...show({ good: done }) }
        return listOf(doors, kids, root)
      },
      code: {
        python: `
def busiest_on_top(doors, counts):
    order = sorted(range(len(doors)), key=lambda i: -counts[i])
    root = None
    for i in order:
        door = doors[i]                          #@ next
        if not root:
            root = TreeNode(door)                #@ root
            continue
        node = root
        while node:
            above = node
            node = node.left if door < node.value else node.right   #@ down
        if door < above.value:
            above.left = TreeNode(door)          #@ hang
        else:
            above.right = TreeNode(door)         #@ hang-right
    return root                                  #@ done
`,
        js: `
function busiestOnTop(doors, counts) {
  const order = doors.map((_, i) => i).sort((a, b) => counts[b] - counts[a]);
  let root = null;
  for (const i of order) {
    const door = doors[i];                       //@ next
    if (!root) {
      root = new TreeNode(door);                 //@ root
      continue;
    }
    let node = root, above = null;
    while (node) {
      above = node;
      node = door < node.value ? node.left : node.right;   //@ down
    }
    if (door < above.value) above.left = new TreeNode(door);   //@ hang
    else above.right = new TreeNode(door);       //@ hang-right
  }
  return root;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode busiestOnTop(int[] doors, int[] counts) {
    Integer[] order = new Integer[doors.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> Integer.compare(counts[b], counts[a]));
    TreeNode root = null;
    for (int i : order) {
      int door = doors[i];                       //@ next
      if (root == null) {
        root = new TreeNode(door);               //@ root
        continue;
      }
      TreeNode node = root, above = null;
      while (node != null) {
        above = node;
        node = door < node.value ? node.left : node.right;   //@ down
      }
      if (door < above.value) above.left = new TreeNode(door);   //@ hang
      else above.right = new TreeNode(door);     //@ hang-right
    }
    return root;                                 //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

TreeNode* busiestOnTop(vector<int> doors, vector<int> counts) {
  vector<int> order(doors.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) { return counts[a] > counts[b]; });
  TreeNode* root = nullptr;
  for (int i : order) {
    int door = doors[i];                         //@ next
    if (!root) {
      root = new TreeNode(door);                 //@ root
      continue;
    }
    TreeNode *node = root, *above = nullptr;
    while (node) {
      above = node;
      node = door < node->value ? node->left : node->right;   //@ down
    }
    if (door < above->value) above->left = new TreeNode(door);   //@ hang
    else above->right = new TreeNode(door);      //@ hang-right
  }
  return root;                                   //@ done
}
`,
      },
    },
    {
      id: 'along-the-right-edge',
      name: 'Walk along the corridor and mend the right edge',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every room joins the right edge once and leaves it at most once. So all the loops together take at most 2 · n steps, however the visits lie.',
      idea: [
        'Add the rooms in the order of the corridor. The new one has the largest door number, so nothing can be on its right, and it belongs to the right edge: the way from the root that always goes right.',
        'On this edge the visits fall from top to bottom. Go up from its end and pass all rooms with fewer visits than the new one. They have to be below it, and since their doors are smaller, on its left.',
        'So the last one that was passed becomes the left child of the new room, together with everything below it. The new room itself becomes the right child of the room where you stopped.',
        'Keep the rooms of the edge on a pile, the lowest on top. Then going up means taking rooms off.',
      ],
      right: 'Before each step the tree is right for all rooms so far. The new room comes below all busier rooms of the edge and above all others, so the visits still fall on every way down. Only a piece of the edge moves, and it moves to the left of a larger door. So the doors keep their order too.',
      use: 'When the keys are already sorted. The same walk answers for each bar in a row which is the next higher one on both sides.',
      views: { visits: { type: 'row', label: 'visits, the right edge in blue', bars: true, index: false }, tree: { type: 'tree', label: 'tree so far, the right edge in blue' } },
      *steps({ doors, counts }) {
        const n = doors.length, kids = doors.map(() => [null, null]), edge = []
        for (let i = 0; i < n; i++) {
          const off = []
          while (edge.length && counts[edge.at(-1)] < counts[i]) off.push(edge.pop())
          const last = off.at(-1) ?? null, above = edge.at(-1) ?? null
          kids[i][0] = last
          if (above !== null) kids[above][1] = i
          edge.push(i)
          const moved = below(kids, last), say = !i ? `Room ${doors[i]} comes first. For now it is the whole tree.`
            : !off.length ? `${doors[i]} has ${counts[i]} ${counts[i] === 1 ? 'visit' : 'visits'}, fewer than room ${doors[above]}. It becomes the right child of ${doors[above]}.`
              : `${doors[i]} has ${counts[i]} visits, more than ${off.length > 1 ? 'rooms' : 'room'} ${and(off.map((k) => doors[k]))}. ${doors[last]} goes to its left${moved.length > 1 ? ' with all below it' : ''}. ${above === null ? `${doors[i]} is the new root.` : `${doors[i]} hangs on the right of ${doors[above]}.`}`
          yield { at: ['node', ...(off.length ? ['pass', 'left'] : []), ...(above === null ? [] : ['right'])], say, vars: { door: doors[i], passed: off.length }, visits: { cells: counts, tone: { now: [i], pair: edge.slice(0, -1), good: moved, kept: upTo(i).filter((k) => !edge.includes(k) && !moved.includes(k)) } }, tree: { cells: doors, kids: kids.map((k) => [...k]), root: edge[0], notes: notes(counts, upTo(i + 1)), tone: { now: [i], pair: edge.slice(0, -1), good: moved, kept: upTo(i).filter((k) => !edge.includes(k) && !moved.includes(k)) } } }
        }
        yield { at: 'done', say: n ? `The end of the corridor is reached. The first room of the edge is the root: ${doors[edge[0]]}.` : 'There are no rooms, so the tree is empty.', visits: { cells: counts, tone: { good: upTo(n) } }, tree: { cells: doors, kids, root: edge[0] ?? null, notes: notes(counts, upTo(n)), tone: { good: upTo(n) } } }
        return listOf(doors, kids, edge[0] ?? null)
      },
      code: {
        python: `
def busiest_on_top(doors, counts):
    edge = []
    for door, count in zip(doors, counts):
        node = TreeNode(door)                    #@ node
        while edge and edge[-1][0] < count:
            node.left = edge.pop()[1]            #@ pass left
        if edge:
            edge[-1][1].right = node             #@ right
        edge.append((count, node))
    return edge[0][1] if edge else None          #@ done
`,
        js: `
function busiestOnTop(doors, counts) {
  const edge = [], visits = [];
  for (let i = 0; i < doors.length; i++) {
    const node = new TreeNode(doors[i]);         //@ node
    while (edge.length > 0 && visits[visits.length - 1] < counts[i]) {
      node.left = edge.pop();                    //@ pass left
      visits.pop();
    }
    if (edge.length > 0) edge[edge.length - 1].right = node;   //@ right
    edge.push(node);
    visits.push(counts[i]);
  }
  return edge.length > 0 ? edge[0] : null;       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode busiestOnTop(int[] doors, int[] counts) {
    Deque<TreeNode> edge = new ArrayDeque<>();
    Deque<Integer> visits = new ArrayDeque<>();
    for (int i = 0; i < doors.length; i++) {
      TreeNode node = new TreeNode(doors[i]);    //@ node
      while (!edge.isEmpty() && visits.peek() < counts[i]) {
        node.left = edge.pop();                  //@ pass left
        visits.pop();
      }
      if (!edge.isEmpty()) edge.peek().right = node;   //@ right
      edge.push(node);
      visits.push(counts[i]);
    }
    return edge.peekLast();                      //@ done
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

TreeNode* busiestOnTop(const vector<int>& doors, const vector<int>& counts) {
  vector<pair<int, TreeNode*>> edge;
  for (size_t i = 0; i < doors.size(); i++) {
    TreeNode* node = new TreeNode(doors[i]);     //@ node
    while (!edge.empty() && edge.back().first < counts[i]) {
      node->left = edge.back().second;           //@ pass left
      edge.pop_back();
    }
    if (!edge.empty()) edge.back().second->right = node;   //@ right
    edge.push_back({counts[i], node});
  }
  return edge.empty() ? nullptr : edge[0].second;   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the middle room of each part and forgets the visits',
      js: `
function busiestOnTop(doors, counts) {
  function build(first, last) {
    if (first > last) return null;
    const middle = (first + last) >> 1, node = new TreeNode(doors[middle]);
    node.left = build(first, middle - 1);
    node.right = build(middle + 1, last);
    return node;
  }
  return build(0, doors.length - 1);
}
`,
    },
    {
      name: 'Fills the levels by visits and forgets the door numbers',
      js: `
function busiestOnTop(doors, counts) {
  const nodes = doors.map((_, i) => i).sort((a, b) => counts[b] - counts[a]).map((i) => new TreeNode(doors[i]));
  nodes.forEach((node, i) => {
    node.left = nodes[2 * i + 1] || null;
    node.right = nodes[2 * i + 2] || null;
  });
  return nodes[0] || null;
}
`,
    },
    {
      name: 'Hangs the first room that was passed on the left, not the last',
      js: `
function busiestOnTop(doors, counts) {
  const edge = [];
  for (let i = 0; i < doors.length; i++) {
    const node = new TreeNode(doors[i]);
    let first = null;
    while (edge.length && edge[edge.length - 1][0] < counts[i]) {
      const passed = edge.pop()[1];
      if (!first) first = passed;
    }
    node.left = first;
    if (edge.length) edge[edge.length - 1][1].right = node;
    edge.push([counts[i], node]);
  }
  return edge.length ? edge[0][1] : null;
}
`,
    },
    {
      name: 'Puts the quietest room on top',
      js: `
function busiestOnTop(doors, counts) {
  function build(first, last) {
    if (first > last) return null;
    let top = first;
    for (let i = first; i <= last; i++) if (counts[i] < counts[top]) top = i;
    const node = new TreeNode(doors[top]);
    node.left = build(first, top - 1);
    node.right = build(top + 1, last);
    return node;
  }
  return build(0, doors.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Building a low tree instead', text: 'The middle room on top makes the tree as low as possible. But here the visits decide, even if the tree becomes one long branch.', wrong: 'Takes the middle room of each part and forgets the visits', shows: { doors: [1, 2, 3], counts: [3, 2, 1] } },
    { title: 'Thinking of the visits only', text: 'A heap also has the largest on top. But in a heap it does not matter who stands on the left. Here smaller doors have to be there, or nobody finds a room.', wrong: 'Fills the levels by visits and forgets the door numbers', shows: { doors: [1, 2, 3], counts: [1, 2, 3] } },
    { title: 'Losing rooms while mending the edge', text: 'The rooms that are passed hang below each other. Whoever takes the lowest one as left child cuts off all that is above it. The last one passed carries the others.', wrong: 'Hangs the first room that was passed on the left, not the last', shows: { doors: [1, 2, 3], counts: [2, 1, 3] } },
    { title: 'Comparing the wrong way round', text: 'If the edge gives way to rooms with fewer visits, the tree stands on its head: the rarest room is on top.', wrong: 'Puts the quietest room on top', shows: { doors: [1, 2], counts: [1, 2] } },
  ],
  questions: [
    { q: 'What happens if the counts are drawn at random?', a: 'Then the tree has the shape of a search tree filled in random order, and that is low almost always. With a million keys a node is about 25 steps below the root on average. So random priorities keep a search tree low without any counting of levels.' },
    { q: 'Is this the tree with the fewest steps for all visits together?', a: 'Not always. With 10, 11 and 12 visits from left to right it is a branch, and all visits cost 12 + 22 + 30 = 64 looks. With the middle room on top it would be 11 + 20 + 24 = 55. The cheapest tree needs dynamic programming.' },
    { q: 'What if two counts are equal?', a: 'Then more than one tree is possible. Agree on a rule, for example that the room further left counts as busier. In the third approach that is already so, because only rooms with really fewer visits are passed.' },
    { q: 'What does the tree tell about a stretch of the corridor?', a: 'The busiest room between two doors is the lowest node that has both doors below it or is one of them. So the question for the highest value in a stretch becomes a question about a common ancestor.' },
    { q: 'Can a room be added later?', a: 'Yes. Hang it in as a leaf by its door number, then turn it upwards as long as its parent has fewer visits. Such a turn keeps the order of the doors.' },
  ],
  related: ['turn-a-tree-at-a-node', 'insert-into-a-search-tree', 'balanced-search-tree-from-a-sorted-list', 'largest-rectangle-under-a-skyline'],
}
