// In a chain without gaps the member at list place i phones the places 2i + 1 and 2i + 2.
const kid = (cells, i, side) => (2 * i + 1 + side < cells.length ? 2 * i + 1 + side : null)
function edge(cells, i, side) { const way = []; for (let at = i; at !== null; at = kid(cells, at, side)) way.push(at); return way }
const members = (n) => `${n} ${n === 1 ? 'member' : 'members'}`
const rowsOf = (n) => `${n} ${n === 1 ? 'row' : 'rows'}`
const numbers = (n, step = 7) => Array.from({ length: n }, (_, i) => (i * step) % 997 + 1)

export default {
  rank: 477,
  title: 'Count the nodes of a complete tree',
  also: ['count complete tree nodes', 'size of a complete binary tree', 'number of nodes without visiting all'],
  level: 'medium',
  tags: ['tree', 'recursion', 'binary search', 'bit tricks'],
  topics: ['trees', 'searching'],
  about: 'In a phone chain everybody calls two others. Count the members without asking each of them.',

  task: [
    'A club passes on news with a phone chain. The first member phones two others, each of these phones two more, and so on. The chain has no gaps: every row is full, except maybe the lowest one, and that one is filled from the left. Whoever joins the club takes the next free place there.',
    'You get the first member as `root`. From each member you only see the two that he or she phones, `left` and `right`. The value of a node is a membership number and says nothing about the size of the club. Return how many members the chain has. Try to do it without going to everybody.',
  ],
  call: {
    name: 'countMembers',
    takes: { root: { type: 'tree', label: 'Members, row by row', min: 1, max: 1000000, upTo: 100000, most: 15 } },
    gives: 'int',
    valid: ({ root }) => (root.includes(null) ? 'Members: a chain has no gaps, so leave out every null.' : undefined),
  },
  examples: [
    { in: { root: [50, 20, 80, 70, 35, 45, 90, 11, 62, 28, 57, 33] }, out: 12, why: 'The three upper rows are full: 1, 2 and 4 members. In the lowest row 5 of 8 places are taken.' },
    { in: { root: [16, 24, 32, 40, 48, 56, 64] }, out: 7, why: 'Here the lowest row is full as well: 1, 2 and 4 members.' },
    { in: { root: [] }, out: 0, why: 'A club without members has no chain.' },
  ],
  limits: [
    { is: '0 to 100,000 members', so: 'Going to everybody takes 100,000 steps. The chain has only 17 rows, and a few hundred steps are enough.', met: ({ root }) => root.length === 100000 },
    { is: 'All rows are full, except maybe the lowest one, which is filled from the left', so: 'The shape is known but for one thing: where the lowest row ends. Only this has to be found out.' },
  ],
  hints: [
    'How many members do 3 full rows have, how many do 4? What is the only thing you do not know about the chain?',
    'Go always to the left until nobody is there, then always to the right. What do you know if both ways have the same number of rows?',
    'If the two ways differ, the lowest row ends somewhere in between. Look at the part on the left and the part on the right. Can both of them have an unfinished row?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the phone chain' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}) => ({ say, tree: { cells, tone } })
      yield draw('Member 50 phones 20 and 80, and each of them phones two more. How many members are there in all?', { now: [0], pair: [1, 2] })
      yield draw('Every row but the lowest is full. Here these are 1, 2 and 4 members, 7 together.', { good: [0, 1, 2, 3, 4, 5, 6] })
      yield draw('The lowest row is filled from the left. It would have 8 places, but only 5 are taken.', { pair: [7, 8, 9, 10, 11] })
      yield draw('7 and 5 make 12. You could go to all of them and count. But the shape is known, only the end of the lowest row is not.', { good: [0, 1, 2, 3, 4, 5, 6], pair: [7, 8, 9, 10], now: [11] })
    },
  },
  hidden: [
    { name: 'One member', in: { root: [5] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two members', in: { root: [5, 9] }, breaks: 'Code that takes the lowest row for full.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits'] },
    { name: 'The first one alone in a new row', in: { root: [31, 14, 27, 65, 48, 72, 53, 86] }, breaks: 'Code that does not count the member where it splits.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits'] },
    { name: 'One place left in the lowest row', in: { root: [12, 25, 38, 41, 54, 67, 71, 84, 97, 13, 26, 39, 42, 55] }, breaks: 'Code that takes the lowest row for full, or that does not count the member where it splits.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits'] },
    { name: 'Exactly half of the lowest row', in: { root: [9, 8, 7, 6, 5] }, breaks: 'Code that reads the digits of the place from the back.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits', 'Reads the digits of the place from the back'] },
    { name: 'One more than half', in: { root: [9, 8, 7, 6, 5, 4] }, breaks: 'Code that takes the lowest row for full, or that does not count the member where it splits.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits'] },
    { name: 'Four full rows', in: { root: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All with the same number', in: { root: [7, 7, 7, 7, 7, 7, 7, 7, 7, 7] }, breaks: 'Code that reads the digits of the place from the back, or that takes the lowest row for full.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits', 'Reads the digits of the place from the back'] },
    { name: '10 full rows', in: { root: numbers(1023) }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: '10 full rows and one member', in: { root: numbers(1024) }, breaks: 'Code that does not count the member where it splits, or that takes the lowest row for full.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits'] },
    { name: 'The largest number, three members', in: { root: [1000000, 999999, 1] }, breaks: 'Code that takes the largest number for the number of members.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that reads the digits of the place from the back, or that does not count the member where it splits.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits', 'Reads the digits of the place from the back'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that reads the digits of the place from the back, or that takes the lowest row for full.', catches: ['Takes the lowest row for full', 'Does not count the member where it splits', 'Reads the digits of the place from the back'] },
  ],
  random: (r, n = r.int(1, 15)) => ({ root: Array.from({ length: n }, () => r.int(1, 99)) }),
  worst: (n) => ({ root: numbers(n) }),

  approaches: [
    {
      id: 'ask-everybody',
      name: 'Go to everybody and count',
      time: 'O(n)', space: 'O(log n)',
      cost: 'Each of the n members is visited once. A chain without gaps has only about log n rows, so no more calls than that are open at once.',
      idea: 'Ask each member: how many are in your part of the chain? That is the number on the left, the number on the right and the member itself. Who phones nobody answers 1. The answer of the first member is the size of the club.',
      right: 'Apart from its top, a part of the chain consists of the part on the left and the part on the right, and nobody is in both. So the three numbers add up to all members of the part. This holds for every tree, with or without gaps.',
      use: 'For every tree whose shape you know nothing about. Here it does too much, because it does not use that the rows are full.',
      views: { tree: { type: 'tree', label: 'phone chain, below: members of the part' } },
      *steps({ root: cells }) {
        const notes = {}, done = []
        let told = false, asked = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { asked }, tree: { cells, tone: { kept: done, ...tone }, notes: { ...notes } } })
        if (!cells.length) { yield draw('none', 'Nobody is there, so the chain has 0 members.'); return 0 }
        yield draw('none', `Ask ${cells[0]}, and through ${cells[0]} everybody below. Where nobody is, the number is 0.`, { now: [0] })
        function* walk(i) {
          if (i === null) return 0
          const kids = [kid(cells, i, 0), kid(cells, i, 1)]
          const l = yield* walk(kids[0]), r = yield* walk(kids[1]), n = l + r + 1
          asked++
          notes[i] = n
          const say = l + r === 0 ? (told ? `${cells[i]} phones nobody either: 1.` : `${cells[i]} phones nobody, so this part has 1 member.`) : `${cells[i]} hears ${l} from the left and ${r} from the right. With ${cells[i]} that makes ${n}.`
          if (l + r === 0) told = true
          yield draw('sum', say, { now: [i], pair: kids.filter((k) => k !== null) })
          done.push(i)
          return n
        }
        const n = yield* walk(0)
        yield draw('sum', `The first member knows it now: ${members(n)}. All ${n} had to be asked.`, { good: [0] })
        return n
      },
      code: {
        python: `
def count_members(root):
    if not root:
        return 0                                                       #@ none
    return count_members(root.left) + count_members(root.right) + 1    #@ sum
`,
        js: `
function countMembers(root) {
  if (!root) return 0;                                                 //@ none
  return countMembers(root.left) + countMembers(root.right) + 1;       //@ sum
}
`,
        java: `
class Solution {
  static int countMembers(TreeNode root) {
    if (root == null) return 0;                                        //@ none
    return countMembers(root.left) + countMembers(root.right) + 1;     //@ sum
  }
}
`,
        cpp: `
int countMembers(TreeNode* root) {
  if (!root) return 0;                                                 //@ none
  return countMembers(root->left) + countMembers(root->right) + 1;     //@ sum
}
`,
      },
    },
    {
      id: 'search-the-last-place',
      name: 'Search the last taken place in the lowest row',
      time: 'O(log² n)', space: 'O(1)',
      cost: 'The lowest row has at most n + 1 places, so a binary search needs about log n tries. Each try is one way down through all rows, log n steps again.',
      idea: [
        'Number the places row by row, beginning with 1. The members that place `p` phones have the places `2p` and `2p + 1`. So the last place that is taken is the number of members.',
        'It lies in the lowest row. Search it there by halves: is the place in the middle taken? If so, look further right, otherwise further left. The way to a place stands in its **binary digits**: after the first 1, a 0 means left and a 1 means right.',
      ],
      right: 'The lowest row is filled from the left. So the taken places come first and the free ones after them, and one look in the middle rules out half of the row. The digits show the way because going left puts a 0 behind the number, that is `2p`, and going right puts a 1 there, that is `2p + 1`.',
      use: 'When memory for open calls is to be saved, or when you also want to know where the next member goes: to the place after the last one.',
      views: { tree: { type: 'tree', label: 'the phone chain, below: number of the place' }, places: { type: 'row', label: 'places of the lowest row', index: false }, digits: { type: 'row', label: 'place in binary digits', index: false } },
      *steps({ root: cells }) {
        const first = edge(cells, 0, 0), rows = cells.length ? first.length : 0
        if (!rows) { yield { at: 'none', say: 'Nobody is there, so the chain has 0 members.', tree: { cells }, places: { cells: [] }, digits: { cells: [] } }; return 0 }
        let low = 2 ** (rows - 1), high = 2 ** rows - 1
        const start = low, all = Array.from({ length: high - low + 1 }, (_, i) => low + i)
        const taken = [], free = []
        const draw = (at, say, tone, notes, digits = [], mark = {}) => ({ at, say, vars: { rows, low, high }, tree: { cells, tone, notes }, places: { cells: all, tone: { good: all.map((_, i) => i).filter((i) => start + i <= low), gone: all.map((_, i) => i).filter((i) => start + i > high), ...mark } }, digits: { cells: digits, tone: digits.length ? { pair: digits.map((_, i) => i).slice(1) } : {} } })
        const numbered = (way) => Object.fromEntries(way.map((i) => [i, i + 1]))
        yield draw('rows', `Always left: the chain has ${rowsOf(rows)}.${rows > 1 ? ` All above the lowest are full. The lowest has the places ${low} to ${high}, and the first of them is taken.` : ' There is only one place, and it is taken.'}`, { pair: first }, numbered(first))
        while (low < high) {
          const mid = (low + high + 1) >> 1, digits = mid.toString(2).split('').map(Number), way = [0]
          for (const d of digits.slice(1)) way.push(2 * way.at(-1) + 1 + d)
          const there = way.at(-1) < cells.length, seen = way.filter((i) => i < cells.length)
          const text = digits.slice(1).map((d) => (d ? 'right' : 'left')).join(', ')
          if (there) { low = mid; taken.push(mid) } else { high = mid - 1; free.push(mid) }
          yield draw(['way', there ? 'taken' : 'free'], `Place ${mid} is ${digits.join('')}. After the first 1: ${text}. ${there ? `Member ${cells[way.at(-1)]} is there, so everything before it is taken too.` : 'Nobody is there, so nobody is behind it either.'}`, there ? { pair: way.slice(0, -1), good: way.slice(-1) } : { pair: seen.slice(0, -1), bad: seen.slice(-1) }, numbered(seen), digits, { now: [mid - start] })
        }
        yield draw('end', `The last taken place is ${low}. The places are numbered from 1 without gaps, so there are ${members(low)}.`, { good: [low - 1] }, { [low - 1]: low }, low.toString(2).split('').map(Number))
        return low
      },
      code: {
        python: `
def count_members(root):
    if not root:
        return 0                                       #@ none
    rows, node = 0, root
    while node:
        rows += 1                                      #@ rows
        node = node.left

    def is_taken(place):
        node = root
        for bit in range(rows - 2, -1, -1):
            node = node.right if place >> bit & 1 else node.left    #@ way
        return node is not None

    low, high = 1 << (rows - 1), (1 << rows) - 1
    while low < high:
        mid = (low + high + 1) // 2
        if is_taken(mid):
            low = mid                                  #@ taken
        else:
            high = mid - 1                             #@ free
    return low                                         #@ end
`,
        js: `
function countMembers(root) {
  if (!root) return 0;                                 //@ none
  let rows = 0;
  for (let node = root; node; node = node.left) { rows++; }  //@ rows

  function isTaken(place) {
    let node = root;
    for (let bit = rows - 2; bit >= 0; bit--) {
      node = (place >> bit) & 1 ? node.right : node.left;    //@ way
    }
    return !!node;
  }

  let low = 1 << (rows - 1), high = (1 << rows) - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (isTaken(mid)) low = mid;                       //@ taken
    else high = mid - 1;                               //@ free
  }
  return low;                                          //@ end
}
`,
        java: `
class Solution {
  static int countMembers(TreeNode root) {
    if (root == null) return 0;                        //@ none
    int rows = 0;
    for (TreeNode node = root; node != null; node = node.left) rows++;  //@ rows
    int low = 1 << (rows - 1), high = (1 << rows) - 1;
    while (low < high) {
      int mid = (low + high + 1) / 2;
      if (isTaken(root, mid, rows)) low = mid;         //@ taken
      else high = mid - 1;                             //@ free
    }
    return low;                                        //@ end
  }

  static boolean isTaken(TreeNode node, int place, int rows) {
    for (int bit = rows - 2; bit >= 0; bit--) {
      node = (place >> bit & 1) == 1 ? node.right : node.left;          //@ way
    }
    return node != null;
  }
}
`,
        cpp: `
bool isTaken(TreeNode* node, int place, int rows) {
  for (int bit = rows - 2; bit >= 0; bit--) {
    node = (place >> bit) & 1 ? node->right : node->left;    //@ way
  }
  return node != nullptr;
}

int countMembers(TreeNode* root) {
  if (!root) return 0;                                 //@ none
  int rows = 0;
  for (TreeNode* node = root; node; node = node->left) rows++;  //@ rows
  int low = 1 << (rows - 1), high = (1 << rows) - 1;
  while (low < high) {
    int mid = (low + high + 1) / 2;
    if (isTaken(root, mid, rows)) low = mid;           //@ taken
    else high = mid - 1;                               //@ free
  }
  return low;                                          //@ end
}
`,
      },
    },
    {
      id: 'compare-the-edges',
      name: 'Compare the left edge with the right edge',
      time: 'O(log² n)', space: 'O(log n)',
      cost: 'In each row at most one part has to be split again, because the other one is full. For every part you go down its two edges, at most log n steps each.',
      idea: [
        'Go from the top always to the left, then always to the right. If both ways have the same number of rows, the lowest row reaches up to the right edge. Then all rows are full, and the number is known: 3 full rows have 2 · 2 · 2 − 1 = 7 members.',
        'If the left way is one row longer, the lowest row ends somewhere in between. Then count the top as 1 and do the same with the part on the left and the part on the right.',
      ],
      right: 'The left edge shows how many rows there are, since the lowest one is filled from the left. The right edge shows whether it is filled to its end. When you split, the lowest row ends in one of the two parts only. The other part has nothing but full rows, so it is done after one comparison and nobody inside is visited.',
      use: 'The one to remember: it is the plain count with a shortcut for full parts. That is why it stays right on any tree in which equal edges mean full rows.',
      views: { tree: { type: 'tree', label: 'left edge blue, right orange, below: members' } },
      *steps({ root: cells }) {
        const notes = {}, seen = new Set(), full = []
        const draw = (at, say, tone = {}) => ({ at, say, tree: { cells, tone: { good: full, ...tone }, notes: { ...notes } } })
        if (!cells.length) { yield draw('none', 'Nobody is there, so the chain has 0 members.'); return 0 }
        const inside = (i) => (i === null ? [] : [i, ...inside(kid(cells, i, 0)), ...inside(kid(cells, i, 1))])
        let told = false
        function* walk(i) {
          const l = edge(cells, i, 0), r = edge(cells, i, 1), v = cells[i], tone = { now: r, pair: l.slice(1) }
          for (const x of [...l, ...r]) seen.add(x)
          if (l.length === r.length) {
            const n = 2 ** l.length - 1
            notes[i] = n
            yield draw(['edges', 'full'], l.length === 1 ? `${v} phones nobody: one full row, 1 member.` : `From ${v} both edges have ${rowsOf(l.length)}. So all rows are full: ${Array(l.length).fill(2).join(' · ')} − 1 = ${n}${told ? '' : ', and nobody inside is asked'}.`, tone)
            if (l.length > 1) told = true
            full.push(...inside(i))
            return n
          }
          const kids = [kid(cells, i, 0), kid(cells, i, 1)]
          yield draw('edges', `From ${v} always left: ${rowsOf(l.length)}. Always right: ${r.length}. ${i === 0 ? 'The lowest row ends in between, so' : 'Not equal,'} ${kids[1] === null ? `go on with ${cells[kids[0]]}. On the right is nobody` : `look at ${cells[kids[0]]} and ${cells[kids[1]]} one by one`}.`, tone)
          const a = yield* walk(kids[0]), b = kids[1] === null ? 0 : yield* walk(kids[1]), n = a + b + 1
          notes[i] = n
          yield draw(b ? 'split' : ['split', 'none'], `${v} itself, ${a} on the left and ${b} on the right: ${n}.`, { now: [i], pair: kids.filter((k) => k !== null) })
          full.push(i)
          return n
        }
        const n = yield* walk(0)
        const never = cells.map((_, i) => i).filter((i) => !seen.has(i))
        yield draw([], `The chain has ${members(n)}. ${never.length ? `${never.length === 1 ? 'One of them was' : `${never.length} of them were`} never asked, they are drawn faint. In a large club that is almost everybody.` : 'In a club this small everybody lies on some edge.'}`, { good: [...seen], gone: never })
        return n
      },
      code: {
        python: `
def count_members(root):
    if not root:
        return 0                                                       #@ none
    left = right = 0
    node = root
    while node:
        left, node = left + 1, node.left                               #@ edges
    node = root
    while node:
        right, node = right + 1, node.right                            #@ edges
    if left == right:
        return 2 ** left - 1                                           #@ full
    return 1 + count_members(root.left) + count_members(root.right)    #@ split
`,
        js: `
function countMembers(root) {
  if (!root) return 0;                                                 //@ none
  let left = 0, right = 0;
  for (let node = root; node; node = node.left) { left++; }            //@ edges
  for (let node = root; node; node = node.right) { right++; }          //@ edges
  if (left === right) return 2 ** left - 1;                            //@ full
  return 1 + countMembers(root.left) + countMembers(root.right);       //@ split
}
`,
        java: `
class Solution {
  static int countMembers(TreeNode root) {
    if (root == null) return 0;                                        //@ none
    int left = 0, right = 0;
    for (TreeNode node = root; node != null; node = node.left) left++;    //@ edges
    for (TreeNode node = root; node != null; node = node.right) right++;  //@ edges
    if (left == right) return (1 << left) - 1;                         //@ full
    return 1 + countMembers(root.left) + countMembers(root.right);     //@ split
  }
}
`,
        cpp: `
int countMembers(TreeNode* root) {
  if (!root) return 0;                                                 //@ none
  int left = 0, right = 0;
  for (TreeNode* node = root; node; node = node->left) left++;         //@ edges
  for (TreeNode* node = root; node; node = node->right) right++;       //@ edges
  if (left == right) return (1 << left) - 1;                           //@ full
  return 1 + countMembers(root->left) + countMembers(root->right);     //@ split
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the lowest row for full',
      js: `
function countMembers(root) {
  let rows = 0;
  for (let node = root; node; node = node.left) { rows++; }
  return 2 ** rows - 1;
}
`,
    },
    {
      name: 'Does not count the member where it splits',
      js: `
function countMembers(root) {
  if (!root) return 0;
  let left = 0, right = 0;
  for (let node = root; node; node = node.left) { left++; }
  for (let node = root; node; node = node.right) { right++; }
  if (left === right) return 2 ** left - 1;
  return countMembers(root.left) + countMembers(root.right);
}
`,
    },
    {
      name: 'Reads the digits of the place from the back',
      js: `
function countMembers(root) {
  if (!root) return 0;
  let rows = 0;
  for (let node = root; node; node = node.left) { rows++; }
  let low = 2 ** (rows - 1), high = 2 ** rows - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    let node = root;
    for (let bit = 0; bit < rows - 1; bit++) { node = (mid >> bit) & 1 ? node.right : node.left; }
    if (node) low = mid;
    else high = mid - 1;
  }
  return low;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the lowest row as full', text: 'From the number of rows alone you only know the most and the least that fit. With 4 rows there can be 8 to 15 members. Where the lowest row ends has to be found out.', wrong: 'Takes the lowest row for full', shows: { root: [6, 3] } },
    { title: 'Leaving out the top of a part', text: 'When a part is split, there are three pieces: left, right and the member at the top. Without the `1 +` one member is lost at every split.', wrong: 'Does not count the member where it splits', shows: { root: [8, 4] } },
    { title: 'Reading the digits in the wrong order', text: 'The first digit after the leading 1 belongs to the first call, right below the top. If you begin with the last digit, as with `% 2`, you end up at another place.', wrong: 'Reads the digits of the place from the back', shows: { root: [1, 2, 3, 4, 5] } },
    { title: 'Going on below a full part', text: 'If you compare the edges but then split in any case, the result is right, but you go to everybody and walk the edges on top of it. The shortcut is what saves the time.' },
  ],
  questions: [
    { q: 'How many steps are that for 100,000 members?', a: 'The chain has 17 rows. In each row you go down the edges of two parts, and these get shorter and shorter. That makes about 600 steps at most, instead of 100,000.' },
    { q: 'Does the shortcut work for every tree?', a: 'No. In a tree with gaps both edges can be equally long although members are missing in the middle. Then only the plain count is right.' },
    { q: 'Why not note the number of members somewhere?', a: 'If you may, do it: a counter that goes up and down with each member answers at once. The search is for the case that you are handed nothing but the tree.' },
    { q: 'Where do I meet such trees?', a: 'A heap has exactly this shape. It is mostly kept in a list, where the place numbers of this page are the places in the list, and then its length is known anyway.' },
    { q: 'What is the difference between complete and full?', a: 'The words are not used in the same way everywhere. Mostly a complete tree may have an unfinished lowest row, filled from the left. If all rows are full, it is called perfect.' },
  ],
  related: ['turn-a-list-into-a-heap', 'depth-of-a-binary-tree', 'is-the-tree-balanced'],
}
