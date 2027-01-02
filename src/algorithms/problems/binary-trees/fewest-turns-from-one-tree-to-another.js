const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const waste = (n) => `${some(n, 'turn')} wasted`
const sizeOf = (cells) => cells.filter((v) => v !== null).length

// A mobile as the numbers just outside each branch: ends[2v] on the left of the branch of v, ends[2v + 1] on its right.
function endsOf(cells) {
  const ends = Array(2 * sizeOf(cells) + 4).fill(0), open = [[0, ends.length / 2 - 1]]
  for (const v of cells) { const at = open.shift(); if (v !== null && at) { ends[2 * v] = at[0]; ends[2 * v + 1] = at[1]; open.push([at[0], v], [v, at[1]]) } }
  return ends
}
const rodsOf = (ends) => range(1, ends.length / 2 - 1)
const byEnds = (ends) => new Map(rodsOf(ends).map((v) => [`${ends[2 * v]}-${ends[2 * v + 1]}`, v]))
function cellsOf(ends) {
  const at = byEnds(ends), open = [[0, ends.length / 2 - 1]], out = []
  while (open.length) { const [l, r] = open.shift(), v = at.get(`${l}-${r}`) ?? null; out.push(v); if (v) open.push([l, v], [v, r]) }
  while (out.at(-1) === null) out.pop()
  return out
}
// The ends of the branch that a turn of v would make, and the turn itself.
const madeBy = (ends, v) => { const l = ends[2 * v], r = ends[2 * v + 1]; return ends[2 * r] === l ? [v, ends[2 * r + 1]] : [ends[2 * l], v] }
function lift(ends, v) {
  const l = ends[2 * v], r = ends[2 * v + 1]
  if (ends[2 * r] === l) { ends[2 * v + 1] = ends[2 * r + 1]; ends[2 * r] = v } else { ends[2 * v] = ends[2 * l]; ends[2 * l + 1] = v }
}
const wrongIn = (ends, wished) => rodsOf(ends).filter((v) => !wished.has(`${ends[2 * v]}-${ends[2 * v + 1]}`))
const differ = ({ now, wish }) => wrongIn(endsOf(now), byEnds(endsOf(wish))).length

// Pairs that need the most turns for their size, found by a program that climbs from one pair to a harder one.
// In the third one the short way looks worse than more than a hundred others. Each number is the left end of the branch of this rod.
const HARD = [
  ['0 1 2 2 1 0 0 7 8 8 8 11 0', '0 1 2 3 4 5 6 7 4 4 3 3 12'],
  ['0 1 1 3 4 3 0', '0 0 2 2 0 5 6'],
  ['0 0 0 0 4 5 6 6 5 5 10 10', '0 1 1 3 4 4 3 7 8 9 7 1'],
].map((pair) => pair.map((text) => {
  const left = [0, ...text.split(' ').map(Number), 0], n = left.length - 2, ends = Array(2 * n + 4).fill(0)
  const fill = (l, r) => { if (r - l < 2) return; const v = left.lastIndexOf(l, r - 1); ends[2 * v] = l; ends[2 * v + 1] = r; fill(l, v); fill(v, r) }
  fill(0, n + 1)
  return ends
}))
const KNOT = HARD[0], HALF = HARD[1], DETOUR = HARD[2], STEP = [[0, 0, 0, 2, 0, 3, 0, 0], [0, 0, 0, 3, 1, 3, 0, 0]]
/** Two mobiles of n rods that are alike but for the knots, each at some place of its own. Knots that find no room stay out. */
function around(r, n, knots) {
  const rods = (k) => k[0].length / 2 - 2, room = (list) => list.reduce((s, k) => s + rods(k), 0) + Math.max(0, list.length - 1)
  while (room(knots) > n) knots = knots.slice(1)
  const pair = [Array(2 * n + 4).fill(0), Array(2 * n + 4).fill(0)]
  const both = (v, l, h) => pair.forEach((ends) => { ends[2 * v] = l; ends[2 * v + 1] = h })
  const lay = (l, h, list) => {
    const free = h - l - 1
    if (free < 1) return
    if (list.length === 1 && (free === rods(list[0]) || r.chance(0.3))) {
      const corners = [l, ...r.shuffle(range(l + 1, h)).slice(0, rods(list[0])).sort((a, b) => a - b), h]
      pair.forEach((ends, side) => { for (let v = 1; v < corners.length - 1; v++) for (const e of [0, 1]) ends[2 * corners[v] + e] = corners[list[0][side][2 * v + e]] })
      for (let i = 1; i < corners.length; i++) lay(corners[i - 1], corners[i], [])
      return
    }
    const cut = list.length > 1 ? list.length >> 1 : r.int(0, list.length), a = list.slice(0, cut), b = list.slice(cut), v = r.int(l + 1 + room(a), h - 1 - room(b))
    both(v, l, h)
    lay(l, v, a)
    lay(v, h, b)
  }
  lay(0, n + 1, knots)
  return { now: cellsOf(pair[0]), wish: cellsOf(pair[1]) }
}

const MOBILE = { type: 'tree', label: 'mobile now' }, WISH = { type: 'tree', label: 'mobile as wished for' }
const SHAPES = { type: 'grid', label: 'new shapes after that many turns' }
const countsOf = (counts, d = counts.length) => ({ rows: [counts.map((c, i) => (i <= d ? c : ''))], top: counts.map((_, i) => i), tone: d < counts.length ? { [d === counts.length - 1 ? 'good' : 'now']: [[0, d]] } : {} })
const RING = { type: 'graph', label: 'the same as lines in a ring' }
const draw = (ends, tone = {}) => {
  const cells = cellsOf(ends), at = new Map(cells.map((v, i) => [v, i]))
  return { cells, tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((v) => at.get(v))])) }
}
/** All shapes, one turn after another, with one shortest way for the picture. `stay`: branches that are never given up. */
function spread(now, wish, stay) {
  const goal = wish.join(), from = new Map([[now.join(), null]]), counts = [1]
  let level = [now]
  while (!from.has(goal)) {
    const next = []
    for (const ends of level) for (const v of rodsOf(ends)) {
      if (stay.has(`${ends[2 * v]}-${ends[2 * v + 1]}`)) continue
      const other = [...ends]
      lift(other, v)
      if (from.has(other.join())) continue
      from.set(other.join(), { ends, v })
      next.push(other)
    }
    level = next
    counts.push(next.length)
  }
  const path = []
  for (let at = wish; at;) { const back = from.get(at.join()); path.unshift({ ends: at, v: back?.v }); at = back?.ends }
  return { counts, path, seen: from.size }
}
const topOf = (ends) => new Map([[`0-${ends.length / 2 - 1}`, 0]])

// What all approaches have in common: reading a mobile, and one turn.
const PY = `def fewest_turns(now, wish):
    def size(rod):
        return size(rod.left) + 1 + size(rod.right) if rod else 0

    def read(rod, left, right, ends):
        if rod:
            ends[2 * rod.value] = left               #@ read
            ends[2 * rod.value + 1] = right          #@ read
            read(rod.left, left, rod.value, ends)
            read(rod.right, rod.value, right, ends)
        return ends

    def lift(ends, rod):
        left, right = ends[2 * rod], ends[2 * rod + 1]
        if ends[2 * right] == left:                  #@ turn
            ends[2 * rod + 1] = ends[2 * right + 1]
            ends[2 * right] = rod
        else:
            ends[2 * rod] = ends[2 * left]
            ends[2 * left + 1] = rod

    n = size(now)
    start = read(now, 0, n + 1, bytearray(2 * n + 4))   #@ read
    goal = read(wish, 0, n + 1, bytearray(2 * n + 4))   #@ read`
const JS = `function read(top) {
  const ends = [];
  const walk = (rod, left, right) => {
    if (!rod) return;
    ends[rod.value] = [left, right];                 //@ read
    walk(rod.left, left, rod.value);
    walk(rod.right, rod.value, right);
  };
  let last = 0;
  for (let rod = top; rod; rod = rod.right) last = rod.value;
  walk(top, 0, last + 1);
  ends[0] = ends[last + 1] = [0, 0];
  return ends.flat();
}

function lift(ends, rod) {
  const left = ends[2 * rod], right = ends[2 * rod + 1];
  if (ends[2 * right] === left) {                    //@ turn
    ends[2 * rod + 1] = ends[2 * right + 1];
    ends[2 * right] = rod;
  } else {
    ends[2 * rod] = ends[2 * left];
    ends[2 * left + 1] = rod;
  }
}`
const JAVA = `  static int size(TreeNode rod) {
    return rod == null ? 0 : size(rod.left) + 1 + size(rod.right);
  }

  static char[] read(TreeNode rod, int left, int right, char[] ends) {
    if (rod == null) return ends;
    ends[2 * rod.value] = (char) left;               //@ read
    ends[2 * rod.value + 1] = (char) right;          //@ read
    read(rod.left, left, rod.value, ends);
    return read(rod.right, rod.value, right, ends);
  }

  static void lift(char[] ends, int rod) {
    int left = ends[2 * rod], right = ends[2 * rod + 1];
    if (ends[2 * right] == left) {                   //@ turn
      ends[2 * rod + 1] = ends[2 * right + 1];
      ends[2 * right] = (char) rod;
    } else {
      ends[2 * rod] = ends[2 * left];
      ends[2 * left + 1] = (char) rod;
    }
  }`
const CPP = `int rodsIn(TreeNode* rod) {
  return rod ? rodsIn(rod->left) + 1 + rodsIn(rod->right) : 0;
}

void read(TreeNode* rod, int left, int right, string& ends) {
  if (!rod) return;
  ends[2 * rod->value] = left;                       //@ read
  ends[2 * rod->value + 1] = right;                  //@ read
  read(rod->left, left, rod->value, ends);
  read(rod->right, rod->value, right, ends);
}

void lift(string& ends, int rod) {
  int left = ends[2 * rod], right = ends[2 * rod + 1];
  if (ends[2 * right] == left) {                     //@ turn
    ends[2 * rod + 1] = ends[2 * right + 1];
    ends[2 * right] = rod;
  } else {
    ends[2 * rod] = ends[2 * left];
    ends[2 * left + 1] = rod;
  }
}`
const GREEDY = `${JS}
function plan(now, wish) {
  const start = read(now), goal = read(wish), n = start.length / 2 - 2, wished = new Set();
  for (let rod = 1; rod <= n; rod++) wished.add(goal[2 * rod] + '-' + goal[2 * rod + 1]);
  const open = (ends) => { const out = []; for (let rod = 1; rod <= n; rod++) if (!wished.has(ends[2 * rod] + '-' + ends[2 * rod + 1])) out.push(rod); return out; };
  const settle = (ends) => {
    for (let again = true; again;) {
      again = false;
      for (const rod of open(ends)) {
        const left = ends[2 * rod], right = ends[2 * rod + 1];
        if (!wished.has(ends[2 * right] === left ? rod + '-' + ends[2 * right + 1] : ends[2 * left] + '-' + rod)) continue;
        lift(ends, rod);
        again = true;
      }
    }
    return open(ends).length;
  };
  return { start, missing: open(start).length, settle, open };
}`

export default {
  rank: 12029,
  title: 'Fewest turns from one tree to another',
  known: ['rotation distance'],
  also: ['tree rotation distance', 'flip distance of triangulations', 'binary tree rotations', 'shortest way between two tree shapes'],
  level: 'very hard',
  sections: ['search-trees', 'graph-search'],
  parts: { 'binary-trees': 'shapes-of-trees' },
  tags: ['tree', 'breadth-first search', 'hash map'],
  topics: ['trees', 'bst', 'balanced-trees'],
  about: 'The rods of a mobile hang below each other as a binary tree. Find the fewest turns that give it the shape that is wished for.',

  task: [
    'A mobile hangs from the ceiling. It is a binary tree of rods: below each rod hangs at most one rod on the left and one on the right. The rods carry the numbers 1 to n from left to right, so below rod v everything on its left has smaller numbers, and everything on its right larger ones.',
    'A **turn** lifts rod v above the rod p it hangs from. Now v hangs where p hung. If v was on the left, p hangs on the right of v from then on, and what was there before goes to the left of p. If v was on the right, it is the other way round.',
    'You get the mobile as it is `now` and the same rods as you `wish` them. Return the fewest turns that lead from one to the other. A rod and all that hangs below it is a **branch**. At most 12 branches of `now` hold a set of rods that no branch of `wish` holds.',
  ],
  call: {
    name: 'fewestTurns',
    takes: {
      now: { type: 'tree', label: 'Mobile now, level by level', min: 1, max: 40, least: 1, upTo: 40, most: 8 },
      wish: { type: 'tree', label: 'Wished mobile, level by level', min: 1, max: 40, least: 1, upTo: 40, most: 8 },
    },
    gives: 'int',
    valid({ now, wish }) {
      if (sizeOf(now) !== sizeOf(wish)) return 'Both mobiles need the same number of rods.'
      for (const cells of [now, wish]) { const ends = endsOf(cells); if (cells.some((v) => v !== null && !(ends[2 * v] < v && v < ends[2 * v + 1]))) return 'In both mobiles the rods from left to right have to be 1, 2, 3 and so on.' }
      return differ({ now, wish }) > 12 ? 'More than 12 branches of the first mobile are not in the second one.' : undefined
    },
  },
  examples: [
    { in: { now: [8, 1, null, null, 2, null, 6, 5, 7, 4, null, null, null, 3], wish: [1, null, 4, 2, 7, null, 3, 5, 8, null, null, null, 6] }, out: 8, why: 'Six branches of the first mobile are not in the second one, so at least six turns are needed. Two more only make room. One way is to lift 1, 2, 7, 5, 4, 7, 4 and 4, in this order.' },
    { in: { now: [4, 2, null, 1, 3], wish: [1, null, 3, 2, 4] }, out: 4, why: 'Three branches differ, but no turn makes one of the wished ones at once. So one turn goes before the three.' },
    { in: { now: [2, 1, 3], wish: [1, null, 2, null, 3] }, out: 1, why: 'Lift 1 above 2. The 3 stays below the 2.' },
  ],
  limits: [
    { is: '1 to 40 rods', so: 'They can hang in more than 10²¹ shapes. A search that treats all rods alike never ends.' },
    { is: 'At most 12 branches that differ', so: 'Even if all twelve lie in one knot, 742,900 shapes are possible there. A search is fine, but it should look at a small part of them only.', met: (input) => differ(input) === 12 },
  ],
  hints: [
    'The rods of a branch always have numbers in a row. So write each mobile as a list of such stretches. What does a turn change in this list?',
    'A turn exchanges exactly one stretch for another one. So how many turns are needed at least? And is it ever good to break a branch that both mobiles have?',
    'If a turn makes a wished branch, do it at once. Only when there is no such turn, something has to be tried out. So do not search by the number of turns, but by the number of turns that bring nothing.',
  ],
  asks: {
    views: { mobile: MOBILE, wish: WISH },
    *steps({ now, wish }) {
      const ends = endsOf(now), goal = draw(endsOf(wish)), wished = byEnds(endsOf(wish))
      yield { say: 'Eight rods, and below the same eight as they are wished for. From left to right they are 1 to 8 in both.', mobile: draw(ends), wish: goal }
      yield { say: 'Rod 7 hangs on the right of 6. Lift it above 6.', mobile: draw(ends, { now: [7], pair: [6] }), wish: goal }
      lift(ends, 7)
      yield { say: 'Now 7 hangs where 6 hung, and 6 on the left of 7 with all that it carried. That was one turn.', mobile: draw(ends, { now: [7], pair: [6] }), wish: goal }
      for (const v of [1, 2, 5]) lift(ends, v)
      yield { say: 'Lift 1, 2 and 5 as well, one after the other. After four turns it still looks quite different.', mobile: draw(ends, { now: [1, 2, 5] }), wish: goal }
      for (const v of [4, 7, 4, 4]) lift(ends, v)
      yield { say: 'Then lift 4, 7, 4 and once more 4, and everything hangs as it should. That makes 8 turns, and 7 are not enough.', mobile: draw(ends, { good: rodsOf(ends).filter((v) => wished.has(`${ends[2 * v]}-${ends[2 * v + 1]}`)) }), wish: goal }
    },
  },
  hidden: [
    { name: 'One rod', in: { now: [1], wish: [1] }, breaks: 'Looking for a turn first and comparing afterwards. Here nothing can be lifted, and the answer is 0.' },
    { name: 'Nothing to do', in: { now: [3, 2, 5, 1, null, 4], wish: [3, 2, 5, 1, null, 4] }, breaks: 'Bringing both mobiles into some third shape. They hang alike already, so 0 turns are enough.', catches: ['Straightens both mobiles'] },
    { name: 'A rod on the right', in: { now: [1, null, 2, null, 3], wish: [3, 2, null, 1] }, breaks: 'Lifting only rods that hang on the left. Here 2 and then 3 have to rise from the right.', catches: ['Lifts only rods on the left'] },
    { name: 'One turn that brings nothing', in: { now: [3, 2, 4, 1], wish: [1, null, 4, 2, null, null, 3] }, breaks: 'Counting the branches that differ. There are three, but none of them can be made in the first turn.', catches: ['Counts the branches that differ'] },
    { name: 'Two turns that bring nothing', in: { now: [1, null, 6, 5, null, 2, null, null, 3, null, 4], wish: [4, 3, 6, 2, null, 5, null, 1] }, breaks: 'Adding one turn at most. Here the first one still opens no way, and a second one has to follow.', catches: ['Adds one turn if none is free', 'Takes the turn that looks best'] },
    { name: 'The best looking turn is a trap', in: { now: [3, 1, 5, null, 2, 4, 6, null, null, null, null, null, 7], wish: [7, 1, null, null, 6, 2, null, null, 4, 3, 5] }, breaks: 'Choosing the turn after which the fewest branches are wrong. Another one leaves more of them at first and is shorter in the end.', catches: ['Takes the turn that looks best'] },
    { name: 'Once more a trap', in: { now: [7, 4, null, 2, 5, 1, 3, null, 6], wish: [1, null, 3, 2, 6, null, null, 5, 7, 4] }, breaks: 'Trusting a turn because it helped last time. All of them have to be tried out, side by side.', catches: ['Takes the turn that looks best'] },
    { name: 'Two knots below one rod', in: { now: [5, 3, 8, 2, 4, 7, 9, 1, null, null, null, 6], wish: [5, 1, 6, null, 4, null, 9, 2, null, 7, null, null, 3, null, 8] }, breaks: 'Adding a single turn for both sides. Left and right know nothing of each other, and each needs one that brings nothing.', catches: ['Adds one turn if none is free'] },
    { name: 'Alike at first sight', in: { now: [1, null, 3, 2], wish: [3, 1, null, null, 2] }, breaks: 'Naming a shape by how many rods hang directly below each one. Here these numbers are 1, 0 and 1 in both, and still one turn is needed.', catches: ['Mixes up two shapes'] },
    { name: 'Ten rods, fifteen turns', in: { now: [10, 1, null, null, 9, 8, null, 2, null, null, 7, 3, null, null, 4, null, 6, 5], wish: [3, 2, 4, 1, null, null, 5, null, null, null, 10, 9, null, 6, null, null, 8, 7] }, breaks: 'Believing that a mobile of ten rods is done in ten turns. Nine branches differ, and six more turns bring nothing.', catches: ['Counts the branches that differ', 'Adds one turn if none is free'] },
    { name: 'Largest size, by chance', size: 40, make: 'random', breaks: 'Searching through all shapes. Each of 39 rods can be lifted at any time, and that grows too fast after a few turns.', catches: ['every-shape'], near: ['leave-shared-branches'] },
    { name: 'Largest size, one large knot', size: 40, make: (r, n) => around(r, n, [KNOT]), want: ({ now }) => (sizeOf(now) < 13 ? 0 : 20), breaks: 'Searching by the number of turns even inside the knot. Twenty are needed there, and nearly all of its 742,900 shapes come before the last one.', catches: ['every-shape', 'leave-shared-branches: cpp, js', 'Takes the turn that looks best'], near: ['leave-shared-branches: python, java'] },
    { name: 'Largest size, a knot with a detour', size: 40, make: (r, n) => around(r, n, [DETOUR]), want: ({ now }) => (sizeOf(now) < 12 ? 0 : 16), breaks: 'Going on with the shapes that look best and dropping the rest. Even if a hundred are kept each time, 17 comes out, and 16 turns are enough.', catches: ['every-shape', 'Keeps only the best hundred shapes'], near: ['leave-shared-branches'] },
    { name: 'Largest size, two knots', size: 40, make: (r, n) => around(r, n, [HALF, HALF]), want: ({ now }) => (sizeOf(now) < 7 ? 0 : sizeOf(now) < 15 ? 9 : 18), breaks: 'Going through all rods again and again. In two places at once something has to happen, and nowhere else.', catches: ['every-shape', 'Adds one turn if none is free'], near: ['leave-shared-branches'] },
    { name: 'Largest size, twelve single turns', size: 40, make: (r, n) => around(r, n, Array(12).fill(STEP)), want: (input) => differ(input), breaks: 'Searching at all. Each of the twelve turns makes a wished branch, so nothing has to be tried out.', catches: ['every-shape'] },
  ],
  random(r, n = r.int(1, 7)) {
    const grow = (ends, l, h) => { if (h - l > 1) { const v = r.int(l + 1, h - 1); ends[2 * v] = l; ends[2 * v + 1] = h; grow(ends, l, v); grow(ends, v, h) } return ends }
    const now = grow(Array(2 * n + 4).fill(0), 0, n + 1)
    if (n < 14) return { now: cellsOf(now), wish: cellsOf(grow(Array(2 * n + 4).fill(0), 0, n + 1)) }
    // From one mobile to the other by turns, as long as no more than twelve branches differ.
    const wished = byEnds(now), wish = [...now]
    for (let i = 0; i < 300; i++) {
      const v = r.int(1, n), last = [...wish]
      if (wish[2 * v] === 0 && wish[2 * v + 1] === n + 1) continue
      lift(wish, v)
      if (wrongIn(wish, wished).length > 12) wish.splice(0, wish.length, ...last)
    }
    return { now: cellsOf(now), wish: cellsOf(wish) }
  },
  worst: (n) => ({ now: range(0, 2 * Math.min(n, 13) - 1).map((i) => (i % 2 ? null : i / 2 + 1)), wish: range(0, 2 * Math.min(n, 13) - 1).map((i) => (i % 2 ? Math.min(n, 13) - (i + 1) / 2 : i ? null : Math.min(n, 13))) }),

  approaches: [
    {
      id: 'every-shape',
      name: 'Look at all shapes, one turn after another',
      time: 'O(4ⁿ · n²)', space: 'O(4ⁿ · n)', growth: false,
      cost: 'For n rods. Ten rods have 16,796 shapes, and 20 already 6.5 billion. Before the last turn the search may have seen nearly all of them, each with n − 1 turns to try.',
      idea: [
        'Shapes are like places on a map, and a turn is a road between two of them. So a search in growing circles finds the fewest turns: first all shapes that are one turn away, then those that need two, and so on.',
        'To turn and to compare quickly, write down for each rod the two numbers just outside its branch. In the branch of a rod with the ends 3 and 8 are the rods 4 to 7. If it is lifted, only its own ends and those of the rod above change.',
        'A list of these ends is also the name of a shape. Shapes that were seen before are left out.',
      ],
      right: 'A rod is on the left of the one above exactly if both branches have the same left end, and then the rod above is the right end. So the ends say where everything hangs. The circles grow by one turn each, so the wished shape is met for the first time after the fewest turns. It is always met, because any mobile can be straightened by turns, and turns can be taken back.',
      use: 'For up to about ten rods, and to check a quicker way on small mobiles.',
      views: { mobile: MOBILE, wish: WISH, shapes: SHAPES },
      *steps({ now, wish }) {
        const a = endsOf(now), b = endsOf(wish), goal = draw(b), { counts, path, seen } = spread(a, b, topOf(a)), last = counts.length - 1
        const row = (d) => countsOf(counts, d)
        yield { at: ['read', 'start'], say: 'Write both mobiles as lists of ends. One shape is known, and it needs 0 turns.', vars: { turns: 0 }, mobile: draw(a), wish: goal, shapes: row(0) }
        for (let d = 1; d <= last; d++) yield { at: ['circle', 'turn', 'new'], say: `${some(d, 'turn')}: ${counts[d] === 1 ? '1 shape is' : `${counts[d]} shapes are`} new. ${d === last ? 'The wished one is among them.' : 'The picture shows one on a shortest way.'}`, vars: { turns: d }, mobile: draw(path[d].ends, { [d === last ? 'good' : 'now']: d === last ? rodsOf(a) : [path[d].v] }), wish: goal, shapes: row(d) }
        yield { at: 'end', say: `${seen} shapes were seen. The fewest turns are ${last}.`, vars: { turns: last }, mobile: draw(b), wish: goal, shapes: countsOf(counts) }
        return last
      },
      code: {
        python: `
${PY}
    start, goal = bytes(start), bytes(goal)
    level, seen, turns = [start], {start}, 0         #@ start
    while goal not in seen:
        turns += 1                                   #@ circle
        following = []
        for ends in level:                           #@ circle
            for rod in range(1, n + 1):
                left, right = ends[2 * rod], ends[2 * rod + 1]
                if left == 0 and right == n + 1:
                    continue
                other = bytearray(ends)              #@ turn
                lift(other, rod)                     #@ turn
                name = bytes(other)
                if name not in seen:
                    seen.add(name)                   #@ new
                    following.append(name)           #@ new
        level = following
    return turns                                     #@ end
`,
        js: `
${JS}

function fewestTurns(now, wish) {
  const start = read(now), goal = read(wish), n = start.length / 2 - 2;   //@ read
  const seen = new Set([start.join()]);              //@ start
  let level = [start], turns = 0;                    //@ start
  while (!seen.has(goal.join())) {
    turns++;                                         //@ circle
    const next = [];
    for (const ends of level) {                      //@ circle
      for (let rod = 1; rod <= n; rod++) {
        if (ends[2 * rod] === 0 && ends[2 * rod + 1] === n + 1) continue;
        const other = ends.slice();                  //@ turn
        lift(other, rod);                            //@ turn
        const name = other.join();
        if (seen.has(name)) continue;
        seen.add(name);                              //@ new
        next.push(other);                            //@ new
      }
    }
    level = next;
  }
  return turns;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
${JAVA}

  static int fewestTurns(TreeNode now, TreeNode wish) {
    int n = size(now), turns = 0;                    //@ start
    char[] start = read(now, 0, n + 1, new char[2 * n + 4]);   //@ read
    char[] end = read(wish, 0, n + 1, new char[2 * n + 4]);   //@ read
    String goal = new String(end);
    Set<String> seen = new HashSet<>(List.of(new String(start)));   //@ start
    List<char[]> level = List.of(start);             //@ start
    while (!seen.contains(goal)) {
      turns++;                                       //@ circle
      List<char[]> next = new ArrayList<>();
      for (char[] ends : level) {                    //@ circle
        for (int rod = 1; rod <= n; rod++) {
          if (ends[2 * rod] == 0 && ends[2 * rod + 1] == n + 1) continue;
          char[] other = ends.clone();               //@ turn
          lift(other, rod);                          //@ turn
          if (seen.add(new String(other))) next.add(other);   //@ new
        }
      }
      level = next;
    }
    return turns;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

${CPP}

int fewestTurns(TreeNode* now, TreeNode* wish) {
  int n = rodsIn(now), turns = 0;                    //@ start
  string start(2 * n + 4, 0), goal = start;
  read(now, 0, n + 1, start);                        //@ read
  read(wish, 0, n + 1, goal);                        //@ read
  vector<string> level = {start};                    //@ start
  unordered_set<string> seen = {start};              //@ start
  while (!seen.count(goal)) {
    turns++;                                         //@ circle
    vector<string> next;
    for (const string& ends : level) {               //@ circle
      for (int rod = 1; rod <= n; rod++) {
        if (ends[2 * rod] == 0 && ends[2 * rod + 1] == n + 1) continue;
        string other = ends;                         //@ turn
        lift(other, rod);                            //@ turn
        if (seen.insert(other).second) next.push_back(other);   //@ new
      }
    }
    level = next;
  }
  return turns;                                      //@ end
}
`,
      },
    },
    {
      id: 'leave-shared-branches',
      name: 'Never touch a branch that both have',
      time: 'O(4ᵈ · d · n)', space: 'O(4ᵈ · n)', growth: false,
      cost: 'With d branches that differ. In the worst case all of them lie in one knot of d + 1 rods. For d = 12 that knot has 742,900 shapes, and each is looked at with up to 12 turns.',
      idea: [
        'The rods of a branch always have numbers in a row, so a mobile is a set of stretches, one for each rod. Lift v above p: now v has the stretch that p had, and p gets a new one. All others stay. So a turn exchanges **one** stretch for another.',
        'A stretch that both mobiles have may stay as it is. A shortest way never breaks it. So each shared branch separates what is below it from what is above it, and only the knots between have to be solved.',
        'The search is the same as before, but a rod whose branch is wished for is never lifted. In a large mobile with few differences that leaves nearly nothing to try.',
      ],
      right: [
        'Draw the numbers 0 to n + 1 as the corners of a ring. A branch with the ends x and y is a line from x to y. The lines of a mobile never cross, and a turn takes one line out and puts in the other diagonal of the same four-sided piece.',
        'Say a row of turns breaks the shared line x–y and makes it again later. Push all lines that cross x–y to its end x, in every picture of the row, and draw x–y itself. Neighbouring pictures stay equal or one turn apart. Just before x–y is made again a single line crosses it, so there both pictures become equal. That saves a turn, so the row was not the shortest.',
      ],
      use: 'When two large trees differ in a few places only. It is also the first step of every better method.',
      views: { mobile: MOBILE, wish: WISH, shapes: SHAPES },
      *steps({ now, wish }) {
        const a = endsOf(now), b = endsOf(wish), goal = draw(b), shared = byEnds(b), { counts, path, seen } = spread(a, b, shared), last = counts.length - 1
        const row = (d) => countsOf(counts, d), green = (ends) => rodsOf(ends).filter((v) => shared.has(`${ends[2 * v]}-${ends[2 * v + 1]}`))
        yield { at: ['read', 'wished', 'start'], say: `Green rods have a branch that is wished for, with just these rods. Here ${green(a).length === 1 ? '1 rod is' : `${green(a).length} rods are`} green. A green rod is never lifted.`, vars: { turns: 0 }, mobile: draw(a, { good: green(a) }), wish: goal, shapes: row(0) }
        for (let d = 1; d <= last; d++) yield { at: ['circle', 'stay', 'turn', 'new'], say: `${some(d, 'turn')}: ${counts[d] === 1 ? '1 shape is' : `${counts[d]} shapes are`} new. ${d === last ? 'The wished one is among them.' : `In the picture ${green(path[d].ends).length} of ${a.length / 2 - 2} branches are right.`}`, vars: { turns: d }, mobile: draw(path[d].ends, { good: green(path[d].ends).filter((v) => d === last || v !== path[d].v), ...(d === last ? {} : { now: [path[d].v] }) }), wish: goal, shapes: row(d) }
        yield { at: 'end', say: `${seen} shapes were seen. The fewest turns are ${last}.`, vars: { turns: last }, mobile: draw(b), wish: goal, shapes: countsOf(counts) }
        return last
      },
      code: {
        python: `
${PY}
    wished = [[False] * (n + 2) for _ in range(n + 2)]
    for rod in range(1, n + 1):
        wished[goal[2 * rod]][goal[2 * rod + 1]] = True   #@ wished
    start, goal = bytes(start), bytes(goal)
    level, seen, turns = [start], {start}, 0         #@ start
    while goal not in seen:
        turns += 1                                   #@ circle
        following = []
        for ends in level:                           #@ circle
            for rod in range(1, n + 1):
                left, right = ends[2 * rod], ends[2 * rod + 1]
                if wished[left][right]:               #@ stay
                    continue
                other = bytearray(ends)              #@ turn
                lift(other, rod)                     #@ turn
                name = bytes(other)
                if name not in seen:
                    seen.add(name)                   #@ new
                    following.append(name)           #@ new
        level = following
    return turns                                     #@ end
`,
        js: `
${JS}

function fewestTurns(now, wish) {
  const start = read(now), goal = read(wish), n = start.length / 2 - 2;   //@ read
  const wished = start.map(() => []);
  for (let rod = 1; rod <= n; rod++) {
    wished[goal[2 * rod]][goal[2 * rod + 1]] = true;   //@ wished
  }
  const seen = new Set([start.join()]);              //@ start
  let level = [start], turns = 0;                    //@ start
  while (!seen.has(goal.join())) {
    turns++;                                         //@ circle
    const next = [];
    for (const ends of level) {                      //@ circle
      for (let rod = 1; rod <= n; rod++) {
        if (wished[ends[2 * rod]][ends[2 * rod + 1]]) continue;   //@ stay
        const other = ends.slice();                  //@ turn
        lift(other, rod);                            //@ turn
        const name = other.join();
        if (seen.has(name)) continue;
        seen.add(name);                              //@ new
        next.push(other);                            //@ new
      }
    }
    level = next;
  }
  return turns;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
${JAVA}

  static int fewestTurns(TreeNode now, TreeNode wish) {
    int n = size(now), turns = 0;                    //@ start
    char[] start = read(now, 0, n + 1, new char[2 * n + 4]);   //@ read
    char[] end = read(wish, 0, n + 1, new char[2 * n + 4]);   //@ read
    boolean[][] wished = new boolean[n + 2][n + 2];
    for (int rod = 1; rod <= n; rod++) {
      wished[end[2 * rod]][end[2 * rod + 1]] = true;   //@ wished
    }
    String goal = new String(end);
    Set<String> seen = new HashSet<>(List.of(new String(start)));   //@ start
    List<char[]> level = List.of(start);             //@ start
    while (!seen.contains(goal)) {
      turns++;                                       //@ circle
      List<char[]> next = new ArrayList<>();
      for (char[] ends : level) {                    //@ circle
        for (int rod = 1; rod <= n; rod++) {
          if (wished[ends[2 * rod]][ends[2 * rod + 1]]) continue;   //@ stay
          char[] other = ends.clone();               //@ turn
          lift(other, rod);                          //@ turn
          if (seen.add(new String(other))) next.add(other);   //@ new
        }
      }
      level = next;
    }
    return turns;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

${CPP}

int fewestTurns(TreeNode* now, TreeNode* wish) {
  int n = rodsIn(now), turns = 0;                    //@ start
  string start(2 * n + 4, 0), goal = start;
  read(now, 0, n + 1, start);                        //@ read
  read(wish, 0, n + 1, goal);                        //@ read
  vector<vector<bool>> wished(n + 2, vector<bool>(n + 2));
  for (int rod = 1; rod <= n; rod++) {
    wished[goal[2 * rod]][goal[2 * rod + 1]] = true;   //@ wished
  }
  vector<string> level = {start};                    //@ start
  unordered_set<string> seen = {start};              //@ start
  while (!seen.count(goal)) {
    turns++;                                         //@ circle
    vector<string> next;
    for (const string& ends : level) {               //@ circle
      for (int rod = 1; rod <= n; rod++) {
        if (wished[ends[2 * rod]][ends[2 * rod + 1]]) continue;   //@ stay
        string other = ends;                         //@ turn
        lift(other, rod);                            //@ turn
        if (seen.insert(other).second) next.push_back(other);   //@ new
      }
    }
    level = next;
  }
  return turns;                                      //@ end
}
`,
      },
    },
    {
      id: 'count-wasted-turns',
      name: 'Search by the number of wasted turns',
      time: 'O(4ᵈ · d · (n + d²))', space: 'O(4ᵈ · n)', growth: false,
      cost: 'With d branches that differ. The bound is the same, but only shapes without a free turn are kept. For the hardest pair our program found with d = 12 that is 34,193 shapes instead of 742,900.',
      idea: [
        'Every wished branch that is missing costs one turn that makes it. No turn makes two. So the answer is the number of missing branches plus the **wasted** turns, those that make a branch nobody wished for.',
        'If some turn makes a wished branch, do it at once. It is free, because it has to be paid anyway, and it never stands in the way of anything. Go on until no free turn is left.',
        'Then a turn has to be wasted. Try each rod whose branch is not wished for, and make all free turns behind it. What comes out needs one wasted turn. If nothing is finished, waste a second one from each of these shapes, and so on.',
        'The circles of this search grow by wasted turns. There are at most 8 of them instead of 20, and many shapes between are never written down.',
      ],
      right: [
        'No wished branch is given up again, as the second approach shows. So each missing one is made exactly once, and the fewest wasted turns give the fewest turns.',
        'Why may a free turn go first? Let x–y be the wished line it makes. Take a shortest row of turns, and push the crossing lines to x in every picture as before. The first picture becomes the one after the free turn, and the turn that made x–y in the row falls away. So what is left takes one turn less. Two free turns never disturb each other, because wished lines do not cross.',
      ],
      use: 'For trees that differ in up to a dozen branches, and for cutting a shape into triangles another way, which is the same question in a ring.',
      views: { mobile: MOBILE, wish: WISH, ring: RING },
      *steps({ now, wish }) {
        const ends = endsOf(now), b = endsOf(wish), goal = draw(b), wished = byEnds(b), n = ends.length / 2 - 2
        const good = (e) => rodsOf(e).filter((v) => wished.has(`${e[2 * v]}-${e[2 * v + 1]}`))
        const ring = (e, fresh = []) => ({
          nodes: range(0, n + 2), pos: range(0, n + 2).map((i) => { const t = (2 * Math.PI * (i + 0.5)) / (n + 2) + Math.PI / 2; return [-1.5 * Math.cos(t), -Math.sin(t)].map((x) => Math.round(x * 1000) / 1000) }),
          edges: [...range(0, n + 1).map((i) => [i, i + 1]), ...(n > 0 ? [[0, n + 1]] : []), ...rodsOf(e).filter((v) => e[2 * v + 1] - e[2 * v] <= n).map((v) => [e[2 * v], e[2 * v + 1]])],
          paths: { good: good(e).filter((v) => e[2 * v + 1] - e[2 * v] <= n).map((v) => [e[2 * v], e[2 * v + 1]]), now: fresh.filter((line) => rodsOf(e).some((v) => e[2 * v] === line[0] && e[2 * v + 1] === line[1]) && !wished.has(line.join('-'))) },
        })
        const look = (e, lifted = [], fresh = []) => ({ mobile: draw(e, { good: good(e).filter((v) => !lifted.includes(v)), now: lifted }), wish: goal, ring: ring(e, fresh) })
        const settle = (e) => { const done = []; for (let again = true; again;) { again = false; for (const v of rodsOf(e)) { if (wished.has(`${e[2 * v]}-${e[2 * v + 1]}`) || !wished.has(madeBy(e, v).join('-'))) continue; lift(e, v); done.push(v); again = true } } return done }
        const missing = n - good(ends).length
        yield { at: ['read', 'wished', 'begin'], say: missing ? `${missing} of ${n} branches are not wished for. So at least ${some(missing, 'turn')}. In the ring a branch is a line between the two numbers outside it.` : 'All branches are wished for. Nothing has to be lifted.', vars: { missing, wasted: 0 }, ...look(ends) }
        const free = settle(ends)
        let left = n - good(ends).length
        if (free.length) yield { at: ['free', 'turn', 'count'], say: `${free.length === 1 ? 'A free turn: lift' : `${free.length} free turns: lift`} ${free.join(', ')}. ${free.length === 1 ? 'It makes' : 'Each makes'} a wished branch. ${left ? `${left} are still missing, and no free turn is left.` : 'Now nothing is missing.'}`, vars: { missing, wasted: 0 }, ...look(ends, [...new Set(free)]) }
        if (!left) { yield { at: 'none', say: `No turn was wasted. The answer is ${missing}.`, vars: { missing, wasted: 0 }, ...look(ends) }; return missing }
        let level = [ends]
        const seen = new Set([ends.join()])
        for (let wasted = 1; ; wasted++) {
          const next = []
          yield { at: wasted === 1 ? ['stuck', 'waste'] : 'waste', say: wasted === 1 ? 'Now a turn has to be wasted. Try every rod that is not green, and after it all turns that have become free.' : `${wasted === 2 ? 'One wasted turn is' : `${wasted - 1} wasted turns are`} not enough. Go on from the ${some(level.length, 'shape')} found, with one more.`, vars: { missing, wasted }, ...look(level[0]) }
          for (const from of level) for (const v of rodsOf(from)) {
            if (wished.has(`${from[2 * v]}-${from[2 * v + 1]}`)) continue
            const other = [...from], line = madeBy(other, v)
            lift(other, v)
            const then = settle(other), open = n - good(other).length, known = seen.has(other.join())
            const after = then.length ? `Then ${then.join(', ')} ${then.length === 1 ? 'is' : 'are'} free.` : 'Nothing gets free.'
            if (!open) {
              yield { at: ['try', 'turn', 'free', 'end'], say: `${waste(wasted)}, lift ${v}. ${after} Nothing is missing any more: ${missing} + ${wasted} = ${missing + wasted}.`, vars: { missing, wasted }, ...look(other, [v], [line]) }
              return missing + wasted
            }
            yield { at: ['try', 'turn', ...(then.length ? ['free'] : []), 'count', ...(known ? [] : ['keep'])], say: `${waste(wasted)}, lift ${v}. ${after} ${open} still missing${known ? ', and this shape is known already' : ''}.`, vars: { missing, wasted }, ...look(other, [v], [line]) }
            if (!known) { seen.add(other.join()); next.push(other) }
          }
          level = next
        }
      },
      code: {
        python: `
${PY}
    wished = [[False] * (n + 2) for _ in range(n + 2)]
    for rod in range(1, n + 1):
        wished[goal[2 * rod]][goal[2 * rod + 1]] = True   #@ wished
    busy = [v for v in range(1, n + 1)
            if start[2 * v:2 * v + 2] != goal[2 * v:2 * v + 2]]

    def settle(ends):
        while True:
            missing, again = 0, False
            for rod in busy:
                left, right = ends[2 * rod], ends[2 * rod + 1]
                if wished[left][right]:
                    continue
                missing += 1                         #@ count
                hangs_left = ends[2 * right] == left
                if (wished[rod][ends[2 * right + 1]] if hangs_left
                        else wished[ends[2 * left]][rod]):
                    lift(ends, rod)                  #@ free
                    again = True                     #@ free
            if not again:
                return missing                       #@ count

    missing = sum(not wished[start[2 * v]][start[2 * v + 1]] for v in busy)   #@ begin
    wasted = 0                                       #@ begin
    if settle(start) == 0:
        return missing                               #@ none
    level, seen = [start], {bytes(start)}            #@ stuck
    while True:
        wasted += 1                                  #@ waste
        following = []
        for ends in level:
            for rod in busy:
                if wished[ends[2 * rod]][ends[2 * rod + 1]]:
                    continue
                other = ends[:]                      #@ try
                lift(other, rod)                     #@ try
                if settle(other) == 0:               #@ try
                    return missing + wasted          #@ end
                name = bytes(other)
                if name not in seen:
                    seen.add(name)                   #@ keep
                    following.append(other)          #@ keep
        level = following
`,
        js: `
${JS}

function fewestTurns(now, wish) {
  const start = read(now), goal = read(wish), n = start.length / 2 - 2;   //@ read
  const wished = start.map(() => []), busy = [];
  for (let rod = 1; rod <= n; rod++) {
    const left = goal[2 * rod], right = goal[2 * rod + 1];
    wished[left][right] = true;                      //@ wished
    if (start[2 * rod] !== left || start[2 * rod + 1] !== right) busy.push(rod);
  }
  const good = (ends, rod) => wished[ends[2 * rod]][ends[2 * rod + 1]];
  const settle = (ends) => {
    for (;;) {
      let missing = 0, again = false;
      for (const rod of busy) {
        if (good(ends, rod)) continue;
        missing++;                                   //@ count
        const left = ends[2 * rod], right = ends[2 * rod + 1];
        const hangsLeft = ends[2 * right] === left;
        if (hangsLeft ? wished[rod][ends[2 * right + 1]] : wished[ends[2 * left]][rod]) {
          lift(ends, rod);                           //@ free
          again = true;                              //@ free
        }
      }
      if (!again) return missing;                    //@ count
    }
  };
  const missing = busy.filter((rod) => !good(start, rod)).length;   //@ begin
  let wasted = 0;                                    //@ begin
  if (settle(start) === 0) return missing;           //@ none
  const seen = new Set([start.join()]);              //@ stuck
  for (let level = [start]; ;) {                     //@ stuck
    wasted++;                                        //@ waste
    const next = [];
    for (const ends of level) {
      for (const rod of busy) {
        if (good(ends, rod)) continue;
        const other = ends.slice();                  //@ try
        lift(other, rod);                            //@ try
        if (settle(other) === 0) return missing + wasted;   //@ try end
        const name = other.join();
        if (seen.has(name)) continue;
        seen.add(name);                              //@ keep
        next.push(other);                            //@ keep
      }
    }
    level = next;
  }
}
`,
        java: `
import java.util.*;

class Solution {
${JAVA}

  static boolean[][] wished;
  static List<Integer> busy;

  static boolean good(char[] ends, int rod) {
    return wished[ends[2 * rod]][ends[2 * rod + 1]];
  }

  static int settle(char[] ends) {
    while (true) {
      int missing = 0;
      boolean again = false;
      for (int rod : busy) {
        if (good(ends, rod)) continue;
        missing++;                                   //@ count
        int left = ends[2 * rod], right = ends[2 * rod + 1];
        boolean hangsLeft = ends[2 * right] == left;
        if (hangsLeft ? wished[rod][ends[2 * right + 1]] : wished[ends[2 * left]][rod]) {
          lift(ends, rod);                           //@ free
          again = true;                              //@ free
        }
      }
      if (!again) return missing;                    //@ count
    }
  }

  static int fewestTurns(TreeNode now, TreeNode wish) {
    int n = size(now), missing = 0, wasted = 0;      //@ begin
    char[] start = read(now, 0, n + 1, new char[2 * n + 4]);   //@ read
    char[] goal = read(wish, 0, n + 1, new char[2 * n + 4]);   //@ read
    wished = new boolean[n + 2][n + 2];
    busy = new ArrayList<>();
    for (int rod = 1; rod <= n; rod++) {
      int left = goal[2 * rod], right = goal[2 * rod + 1];
      wished[left][right] = true;                    //@ wished
      if (start[2 * rod] != left || start[2 * rod + 1] != right) busy.add(rod);
    }
    for (int rod : busy) if (!good(start, rod)) missing++;   //@ begin
    if (settle(start) == 0) return missing;          //@ none
    Set<String> seen = new HashSet<>(List.of(new String(start)));   //@ stuck
    List<char[]> level = List.of(start);             //@ stuck
    while (true) {
      wasted++;                                      //@ waste
      List<char[]> next = new ArrayList<>();
      for (char[] ends : level) {
        for (int rod : busy) {
          if (good(ends, rod)) continue;
          char[] other = ends.clone();               //@ try
          lift(other, rod);                          //@ try
          if (settle(other) == 0) return missing + wasted;   //@ try end
          if (seen.add(new String(other))) next.add(other);   //@ keep
        }
      }
      level = next;
    }
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

${CPP}

int fewestTurns(TreeNode* now, TreeNode* wish) {
  int n = rodsIn(now), missing = 0, wasted = 0;      //@ begin
  string start(2 * n + 4, 0), goal = start;
  read(now, 0, n + 1, start);                        //@ read
  read(wish, 0, n + 1, goal);                        //@ read
  vector<vector<char>> wished(n + 2, vector<char>(n + 2, 0));
  vector<int> busy;
  for (int rod = 1; rod <= n; rod++) {
    int left = goal[2 * rod], right = goal[2 * rod + 1];
    wished[left][right] = 1;                         //@ wished
    if (start[2 * rod] != left || start[2 * rod + 1] != right) busy.push_back(rod);
  }
  auto good = [&](const string& ends, int rod) {
    return wished[ends[2 * rod]][ends[2 * rod + 1]];
  };
  auto settle = [&](string& ends) {
    while (true) {
      int missing = 0;
      bool again = false;
      for (int rod : busy) {
        if (good(ends, rod)) continue;
        missing++;                                   //@ count
        int left = ends[2 * rod], right = ends[2 * rod + 1];
        bool hangsLeft = ends[2 * right] == left;
        if (hangsLeft ? wished[rod][ends[2 * right + 1]] : wished[ends[2 * left]][rod]) {
          lift(ends, rod);                           //@ free
          again = true;                              //@ free
        }
      }
      if (!again) return missing;                    //@ count
    }
  };
  for (int rod : busy) if (!good(start, rod)) missing++;   //@ begin
  if (settle(start) == 0) return missing;            //@ none
  unordered_set<string> seen = {start};              //@ stuck
  vector<string> level = {start};                    //@ stuck
  while (true) {
    wasted++;                                        //@ waste
    vector<string> next;
    for (const string& ends : level) {
      for (int rod : busy) {
        if (good(ends, rod)) continue;
        string other = ends;                         //@ try
        lift(other, rod);                            //@ try
        if (settle(other) == 0) return missing + wasted;   //@ try end
        if (seen.insert(other).second) next.push_back(other);   //@ keep
      }
    }
    level = next;
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Straightens both mobiles',
      js: `
${JS}
function fewestTurns(now, wish) {
  // Every rod that is not on the right edge needs one turn to get there, in both mobiles.
  const turns = (top) => { let n = read(top).length / 2 - 2; for (let rod = top; rod; rod = rod.right) n--; return n; };
  return turns(now) + turns(wish);
}
`,
    },
    {
      name: 'Counts the branches that differ',
      js: `
${JS}
function fewestTurns(now, wish) {
  const names = (ends) => ends.map((left, i) => (i % 2 ? '' : left + '-' + ends[i + 1])).filter((x) => x);
  const wished = new Set(names(read(wish)));
  return names(read(now)).filter((x) => !wished.has(x)).length;
}
`,
    },
    {
      name: 'Adds one turn if none is free',
      js: `
${GREEDY}
function fewestTurns(now, wish) {
  const { start, missing, settle } = plan(now, wish);
  return missing + (settle(start) ? 1 : 0);
}
`,
    },
    {
      name: 'Takes the turn that looks best',
      js: `
${GREEDY}
function fewestTurns(now, wish) {
  const { start, missing, settle, open } = plan(now, wish);
  let ends = start, turns = missing;
  if (!settle(ends)) return turns;
  for (let i = 0; i < 200; i++) {
    let best = null, least = Infinity;
    for (const rod of open(ends)) {
      const other = ends.slice();
      lift(other, rod);
      const left = settle(other);
      if (left < least) { least = left; best = other; }
    }
    turns++;
    ends = best;
    if (!least) return turns;
  }
  return -1;
}
`,
    },
    {
      name: 'Keeps only the best hundred shapes',
      why: 'It takes a large knot in which the short way looks worse for many turns. In nearly all other mobiles the hundred best shapes are enough.',
      js: `
${GREEDY}
function fewestTurns(now, wish) {
  const { start, missing, settle, open } = plan(now, wish);
  if (!settle(start)) return missing;
  let level = [start];
  for (let turns = missing + 1; turns < 200; turns++) {
    const next = new Map();
    for (const ends of level) for (const rod of open(ends)) {
      const other = ends.slice();
      lift(other, rod);
      const left = settle(other);
      if (!left) return turns;
      next.set(other.join(), { other, left });
    }
    level = [...next.values()].sort((a, b) => a.left - b.left).slice(0, 100).map((x) => x.other);
  }
  return -1;
}
`,
    },
    {
      name: 'Mixes up two shapes',
      js: `
${JS}
function fewestTurns(now, wish) {
  // The name of a shape: how many rods hang directly below each one.
  const name = (ends) => { const n = ends.length / 2 - 2, below = Array(n + 2).fill(0); for (let v = 1; v <= n; v++) { const l = ends[2 * v], r = ends[2 * v + 1]; if (l > 0 || r <= n) below[ends[2 * r] === l ? r : l]++; } return below.join(''); };
  const start = read(now), goal = name(read(wish)), n = start.length / 2 - 2, seen = new Set([name(start)]);
  let level = [start], turns = 0;
  while (!seen.has(goal)) {
    if (!level.length || seen.size > 100000) return -1;
    const next = [];
    for (const ends of level) for (let rod = 1; rod <= n; rod++) {
      if (ends[2 * rod] === 0 && ends[2 * rod + 1] === n + 1) continue;
      const other = ends.slice();
      lift(other, rod);
      if (!seen.has(name(other))) { seen.add(name(other)); next.push(other); }
    }
    level = next;
    turns++;
  }
  return turns;
}
`,
    },
    {
      name: 'Lifts only rods on the left',
      js: `
${JS}
function fewestTurns(now, wish) {
  const start = read(now), goal = read(wish).join(), n = start.length / 2 - 2, seen = new Set([start.join()]);
  let level = [start], turns = 0;
  while (!seen.has(goal)) {
    if (!level.length || seen.size > 200000) return -1;
    const next = [];
    for (const ends of level) for (let rod = 1; rod <= n; rod++) {
      if (ends[2 * ends[2 * rod + 1]] !== ends[2 * rod] || ends[2 * rod + 1] > n) continue;
      const other = ends.slice();
      lift(other, rod);
      if (!seen.has(other.join())) { seen.add(other.join()); next.push(other); }
    }
    level = next;
    turns++;
  }
  return turns;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going over a straight mobile', text: 'Any mobile can be straightened, and the other one as well, so the two rows of turns together always lead to the goal. But that is only some way. It costs turns even if both mobiles are equal.', wrong: 'Straightens both mobiles', shows: { now: [2, 1, 4, null, null, 3], wish: [2, 1, 3, null, null, null, 4] } },
    { title: 'Taking the lower bound for the answer', text: 'The number of missing branches is never too high. But it is too low whenever no free turn is left and something is still missing.', wrong: 'Counts the branches that differ', shows: { now: [4, 1, null, null, 3, 2], wish: [2, 1, 3, null, null, null, 4] } },
    { title: 'Stopping after one wasted turn', text: 'After a wasted turn and all free ones behind it, the search may be stuck again. In a knot of 13 rods up to 8 turns are wasted.', wrong: 'Adds one turn if none is free', shows: { now: [6, 5, null, 4, null, 1, null, null, 2, null, 3], wish: [1, null, 2, null, 3, null, 6, 5, null, 4] } },
    { title: 'Wasting only the turn that looks best', text: 'The turn after which the fewest branches are missing may still lead round a corner. Only free turns may be made without trying the others.', wrong: 'Takes the turn that looks best', shows: { now: [1, null, 2, null, 3, null, 6, 5, null, 4], wish: [6, 5, null, 1, null, null, 4, 2, null, null, 3] } },
    { title: 'Keeping a shape before its free turns are made', text: 'Make the free turns first and look up the shape after that. Otherwise the same position is kept many times, once for each order of its free turns, and the search grows nearly as large as the plain one.' },
  ],
  questions: [
    { q: 'How many turns can be needed at most?', a: 'For n rods with n of at least 11 it is never more than 2n − 6, and there are pairs that need as many. So the 13 rods of a knot with 12 wrong branches take at most 20 turns. For small n the table begins 0, 1, 2, 4, 5, 7, 9, 11, 12 and 15.' },
    { q: 'Would a search from both ends help?', a: 'Yes, for the first two approaches. Two small circles hold fewer shapes than a large one. For the third one it does not fit as well, because a free turn is always free with regard to one goal that stays where it is.' },
    { q: 'Is there a quick method for large trees?', a: 'None is known that is right and quick for every pair. What helps is what was used here: cut at shared branches, and make the free turns at once. The cost then grows with the differences and not with the size.' },
    { q: 'Why is the ring the same question?', a: 'The rods are the corners between 0 and n + 1, and each rod makes a triangle with the two ends of its branch. Together they fill the ring. A turn takes away the line between two triangles and draws the other diagonal of the piece that is left.' },
  ],
  related: ['turn-one-tree-into-another'],
}
