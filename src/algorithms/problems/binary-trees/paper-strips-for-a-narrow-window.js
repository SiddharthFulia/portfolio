const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`
/** The strips by number, level by level: the two children (-1 for none), the last row of each one, and the last row of its branch. */
function strips(cells) {
  const number = new Map(), kids = [], bottom = [], length = []
  let at = 1
  cells.forEach((v, i) => { if (v !== null) number.set(i, number.size) })
  cells.forEach((v, i) => {
    if (v === null) return
    const me = number.get(i)
    length[me] = v
    bottom[me] = (bottom[me] ?? 0) + v
    kids[me] = [0, 1].map(() => { const k = number.get(at++) ?? -1; if (k >= 0) bottom[k] = bottom[me]; return k })
  })
  const deep = [...bottom]
  for (let v = kids.length - 1; v >= 0; v--) for (const k of kids[v]) if (k >= 0) deep[v] = Math.max(deep[v], deep[k])
  return { kids, bottom, length, deep, n: kids.length }
}
// The outermost strip of branch v in one row (side 0 is left, 1 is right), and its distance from the top strip of the branch.
function outermost({ kids, bottom, deep }, shift, v, row, side) {
  let x = 0
  while (bottom[v] < row) { const k = kids[v][side]; v = k >= 0 && deep[k] >= row ? k : kids[v][1 - side]; x += shift[v] }
  return [v, x]
}
/** How far each strip is glued from its parent, and from place 0. */
function glued(t) {
  const shift = Array(t.n).fill(0)
  for (let v = t.n - 1; v >= 0; v--) {
    const [l, r] = t.kids[v]
    let need = 2
    if (l >= 0 && r >= 0) for (let row = t.bottom[v] + 1; row <= Math.min(t.deep[l], t.deep[r]);) { const [a, xa] = outermost(t, shift, l, row, 1), [b, xb] = outermost(t, shift, r, row, 0); need = Math.max(need, xa - xb + 2); row = Math.min(t.bottom[a], t.bottom[b]) + 1 }
    if (l >= 0) shift[l] = -Math.ceil(need / 2)
    if (r >= 0) shift[r] = Math.ceil(need / 2)
  }
  const place = [...shift]
  t.kids.forEach((two, v) => { for (const k of two) if (k >= 0) place[k] += place[v] })
  return { shift, place }
}
/** The window as a table. Rows in which nothing changes are put together when there are many. */
function windowOf(t, place) {
  const last = Math.max(...t.bottom), ends = last <= 14 ? range(1, last + 1) : [...new Set(t.bottom)].sort((a, b) => a - b), from = Math.min(...place), width = Math.max(...place) - from + 1
  const lines = (v) => ends.flatMap((row, i) => (row <= t.bottom[v] && row > t.bottom[v] - t.length[v] ? [i] : [])), cells = (v) => lines(v).map((i) => [i, place[v] - from])
  const left = ends.map((row, i) => { const start = (ends[i - 1] ?? 0) + 1; return start === row ? String(row) : `${start}-${row}` })
  const draw = (shown, tone = {}, arrows) => {
    const rows = ends.map(() => Array(width).fill(''))
    for (const v of shown) for (const [i, c] of cells(v)) rows[i][c] = v
    return { rows, top: range(from, from + width).map(String), left, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.flatMap(cells)])), arrows: arrows?.map(([a, b]) => { const end = cells(a).at(-1); return [end, cells(b).find(([i]) => i > end[0]) ?? cells(b).at(-1)] }) ?? [] }
  }
  return { draw, cells }
}
// A tree from the two children of each strip and its length, level by level.
function listed(kids, length) {
  const cells = [], line = [0]
  for (const v of line) { if (v < 0) { cells.push(null); continue } cells.push(length(v)); line.push(kids[v][0], kids[v][1]) }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
const grow = (n) => ({ kids: Array.from({ length: n }, () => [-1, -1]) })
/** Any shape with n strips. With `late` close to 1 the new ones go to the last places, which makes long branches. */
function shape(r, n, late) {
  const { kids } = grow(n), open = [[0, 0], [0, 1]]
  for (let v = 1; v < n; v++) {
    const at = r.chance(late) ? open.length - 1 - r.int(0, Math.min(3, open.length - 1)) : r.int(0, open.length - 1), [to, side] = open[at]
    open[at] = open.at(-1); open.pop()
    kids[to][side] = v
    open.push([v, 0], [v, 1])
  }
  return kids
}
/** Two lines that hang from the first strip, turning left and right by chance. */
function twoLines(r, n, length) {
  const { kids } = grow(n), half = (n - 1) >> 1
  kids[0] = [1, half + 1 < n ? half + 1 : -1]
  for (let v = 1; v < n - 1; v++) if (v !== half) kids[v][r.int(0, 1)] = v + 1
  return listed(kids, length)
}
/** A long line of short strips. Each one in its upper quarter has one more strip at its right, which reaches a row further down than all those of the strips below. */
function curtain(n) {
  const k = Math.max(1, n >> 2), line = n - k, { kids } = grow(n)
  for (let v = 0; v < line - 1; v++) kids[v][v < k ? 0 : v % 2] = v + 1
  for (let v = 0; v < k; v++) kids[v][1] = line + v
  // Strip v ends in row v + 1, the one at its right in row 2k - v.
  return listed(kids, (v) => (v < line ? 1 : 2 * (k - (v - line)) - 1))
}

const quick = `
function stripPlaces(root) {
  const strips = [root], left = [], right = [], bottom = [root.value];
  const number = (parent, child) => child ? (bottom.push(bottom[parent] + child.value), strips.push(child) - 1) : -1;
  for (let v = 0; v < strips.length; v++) { left.push(number(v, strips[v].left)); right.push(number(v, strips[v].right)); }
  const n = strips.length, pair = () => [new Int32Array(n), new Int32Array(n)];
  const lower = pair(), step = pair(), end = pair(), far = pair(), shift = new Int32Array(n);
  for (let v = 0; v < n; v++) { end[0][v] = end[1][v] = v; lower[0][v] = lower[1][v] = -1; }
  for (let v = n - 1; v >= 0; v--) {
    const l = left[v], r = right[v];
    if (l < 0 && r < 0) continue;
    let half = 1, deepL = l < 0 ? r : l, deepR = r < 0 ? l : r;
    if (l >= 0 && r >= 0) {
      let a = l, b = r, xa = 0, xb = 0, need = 2, lowA, lowB;
      for (;;) {
        need = Math.max(need, xa - xb + 2);
        const row = Math.min(bottom[a], bottom[b]);
        lowA = bottom[a] === row ? lower[1][a] : a;
        lowB = bottom[b] === row ? lower[0][b] : b;
        if (lowA < 0 || lowB < 0) break;
        if (lowA !== a) xa += step[1][a];
        if (lowB !== b) xb += step[0][b];
        a = lowA; b = lowB;
      }
      half = (need + 1) >> 1;
      if (lowA >= 0) {
        const e = end[1][r];
        lower[1][e] = lowA;
        step[1][e] = xa + (lowA === a ? 0 : step[1][a]) - far[1][r] - 2 * half;
        deepR = l;
      } else if (lowB >= 0) {
        const e = end[0][l];
        lower[0][e] = lowB;
        step[0][e] = xb + (lowB === b ? 0 : step[0][b]) - far[0][l] + 2 * half;
        deepL = r;
      }
    }
    if (l >= 0) shift[l] = -half;
    if (r >= 0) shift[r] = half;
    lower[0][v] = l >= 0 ? l : r; step[0][v] = shift[lower[0][v]];
    lower[1][v] = r >= 0 ? r : l; step[1][v] = shift[lower[1][v]];
    end[0][v] = end[0][deepL]; far[0][v] = far[0][deepL] + shift[deepL];
    end[1][v] = end[1][deepR]; far[1][v] = far[1][deepR] + shift[deepR];
  }
  for (let v = 0; v < n; v++) for (const k of [left[v], right[v]]) if (k >= 0) shift[k] += shift[v];
  return [...shift];
}
`
// The quick solution, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), quick)

export default {
  rank: 12032,
  title: 'Paper strips for a narrow window',
  known: ['Tidy tree drawing', 'Reingold-Tilford algorithm', 'Non-layered tidy trees'],
  also: ['draw a tree as narrow as possible', 'place the nodes of a binary tree', 'tree layout with contours and threads', 'compact drawing with nodes of different height'],
  level: 'very hard',
  sections: ['linked-lists', 'two-pointers'],
  parts: { 'binary-trees': 'levels-and-views', 'linked-lists': 'lists-inside-structures', 'two-pointers': 'two-walkers' },
  tags: ['tree', 'linked list', 'two pointers'],
  topics: ['trees', 'linked-lists'],
  about: 'Strips of paper hang from one another in a shop window. Push the branches as close together as they go, and find the place of each strip.',

  task: [
    'Strips of paper decorate a shop window. They hang from one another like a binary tree, and each is one place wide. The value of a node is the length of its strip in rows. The first strip is glued at place 0 and begins in the first row. Its children begin in the row right below its end, and so on.',
    'An only child is glued one place further left than its parent if it is a left child, one further right if it is a right child. With two children both branches are finished first and then move only as a whole: the left one to the left and the right one just as many places to the right.',
    'The two branches come as close as they can. But in each row in which both have paper, every strip of the left branch has to be at least 2 places left of every strip of the right one. Return the place of each strip, level by level and from left to right as in the input. Places left of 0 are negative.',
  ],
  call: {
    name: 'stripPlaces',
    takes: { root: { type: 'tree', label: 'Lengths, level by level', min: 1, max: 100000, least: 1, upTo: 200000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { root: [2, 2, 2, 4, 1, null, 1, null, null, null, null, 1, 3, 3, 1] }, out: [0, -2, 2, -3, -1, 3, 1, 5, 0, 2], why: 'Call the strips 0 to 9 by their place in the answer. Strips 9 and 7 share a row and have to be 2 apart, so 6 and 7 need a distance of 3. It has to be even, so it is 4. For the branches of 1 and 2 the tightest spot is in row 7, between strips 3 and 8.' },
    { in: { root: [1, 1, 1, null, 1, 1] }, out: [0, -2, 2, -1, 1], why: 'The left child has only a right child, and the right child only a left one. These two reach towards each other, so their parents have to be 4 apart.' },
  ],
  limits: [
    { is: '1 to 200,000 strips', so: 'Looking through both branches again at every strip takes billions of steps when the branches are long.' },
    { is: 'Strips of 1 to 100,000 rows', so: 'The window can have 20 billion rows. That is too many to go row by row, and too many for a 32-bit number.', met: ({ root }) => strips(root).bottom.some((row) => row > 2 ** 32) },
    { is: 'Up to 200,000 strips below one another', so: 'Recursion that deep breaks in some languages.', met: ({ root }) => { const { kids, n } = strips(root); return n === 200000 && kids.every(([l, r]) => l < 0 || r < 0) } },
  ],
  hints: [
    'How far apart two branches have to be only depends on two outlines: the right edge of the left branch and the left edge of the right branch. Walk down both at the same time. Which of the two has to go on to its following strip?',
    'The walk may stop where the shorter branch ends. From there on the outline of the whole is that of the longer branch. What would you have to note so that the outline never has to be looked for again?',
    'Keep for each strip which one follows below it on the left and on the right outline, and how far away that one is. Where the shorter branch ends, lay an arrow from its last strip to the strip of the longer one that is there in the following row.',
  ],
  asks: {
    views: { strips: { type: 'tree', label: 'the strips with their lengths' }, window: { type: 'grid', label: 'the window, each strip with its number', look: 'map' } },
    *steps({ root }) {
      const t = strips(root), { place } = glued(t), { draw } = windowOf(t, place), all = range(0, t.n)
      const tree = (tone = {}) => ({ cells: all, kids: t.kids.map((two) => two.filter((k) => k >= 0)), root: 0, notes: Object.fromEntries(all.map((v) => [v, String(t.length[v])])), tone })
      yield { say: `A tree of ${t.n} strips. Below each one stands its length, and in the window it takes that many rows. A child begins right below its parent.`, strips: tree(), window: draw(all) }
      yield { say: 'Strip 5 is an only child, and a right one. So it is glued one place further right than strip 2.', strips: tree({ now: [5], pair: [2] }), window: draw(all, { now: [5], pair: [2] }) }
      yield { say: 'Strips 9 and 7 share row 7 and need 2 places. So 6 and 7 need 3. But 5 has to be in the middle between them, so it is 4.', strips: tree({ now: [6, 7], pair: [9] }), window: draw(all, { now: [6, 7], pair: [9] }) }
      yield { say: 'Strips 3 and 8 are the closest ones of the two large branches. With 1 and 2 only 2 apart, they would be too close.', strips: tree({ now: [1, 2], pair: [3, 8] }), window: draw(all, { now: [1, 2], pair: [3, 8] }) }
      yield { say: 'Row 9 does not matter. Only the right branch has paper there, so there is nothing to keep away from.', strips: tree({ bad: [8] }), window: draw(all, { bad: [8] }) }
      yield { say: `The places from strip 0 to strip ${t.n - 1} are ${place.join(', ')}.`, strips: tree({ good: all }), window: draw(all, { good: all }) }
    },
  },
  hidden: [
    { name: 'A single strip', in: { root: [3] }, breaks: 'Looking for children where there are none. The only strip is at place 0.' },
    { name: 'Only children', in: { root: [1, null, 2, 1, null, null, 3, 1] }, breaks: 'Gluing an only child right below its parent. Here they go right, left, right and left, so places 0 and 1 take turns.' },
    { name: 'Hidden behind a short branch', in: { root: [1, 2, 2, 3, null, 1, 3, null, 2, null, null, 1, null, null, null, 3] }, breaks: 'Forgetting the rest of a longer branch once a shorter one stands before it. Strip 8 sticks out further down.', catches: ['Forgets the longer branch behind the shorter one', 'Forgets that the branches have moved', 'Goes down strip by strip on both sides'] },
    { name: 'The long strip is not over yet', in: { root: [2, 3, 2, null, 1, 1, 3, 2, 1, null, null, 3, null, null, null, 2] }, breaks: 'Going on with the strip below, though the long one still hangs there for some rows.', catches: ['Lays the arrow to the strip after the right one', 'Rounds an odd distance down'] },
    { name: 'Long beside short', in: { root: [1, 6, 1, null, null, 1, null, 1, null, 1] }, breaks: 'Comparing strips of the same level. The long strip 1 hangs beside four short ones, which come closer row by row.', catches: ['Goes down strip by strip on both sides', 'Looks only at the first row of both branches'] },
    { name: 'One below the other', in: { root: [1, 1, 1, 1, 1, 1, 1, null, 3, null, null, null, null, 3] }, breaks: 'Keeping the whole widths of two branches apart. They may reach over each other where no row has both.', catches: ['Keeps the whole widths apart'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Small mistakes at the outlines. Strips of all lengths hang in branches of all sizes.', catches: ['Forgets the longer branch behind the shorter one', 'Lays the arrow to the strip after the right one', 'Keeps the whole widths apart'] },
    { name: 'Largest size, two long branches', size: 200000, make: (r, n) => ({ root: twoLines(r, n, () => 1) }), breaks: 'Looking for the outermost strip from the top again in each row. With 100,000 rows that makes 10 billion steps.', catches: ['from-the-top'] },
    { name: 'Largest size, each reaches further', size: 200000, make: (r, n) => ({ root: curtain(n) }), breaks: 'Searching the longer branch again and again. The 50,000 long strips at the right each uncover one more row of it.', catches: ['from-the-top', 'Goes down strip by strip on both sides'] },
    { name: 'Largest size, 9 billion rows', size: 200000, make: (r, n) => ({ root: twoLines(r, n, () => r.int(90000, 100000)) }), breaks: 'Going row by row, or counting the rows in 32 bits. Each of the two branches reaches down more than 9 billion rows.', catches: ['from-the-top', 'Counts the rows in 32 bits'] },
    { name: 'Largest size, one line', size: 200000, make: (r, n) => { const { kids } = grow(n); for (let v = 0; v < n - 1; v++) kids[v][0] = v + 1; return { root: listed(kids, () => r.int(1, 100000)) } }, want: ({ root }) => range(0, root.filter((v) => v !== null).length).map((v) => (v ? -v : 0)), breaks: 'Recursion that goes 200,000 calls deep. Every strip is a left child, so the last one is at place -199,999.' },
  ],
  random(r, n) {
    if (n !== undefined) return { root: listed(shape(r, n, 0.5), () => r.int(1, 100000)) }
    const most = r.pick([1, 2, 3, 5])
    return { root: listed(shape(r, r.int(1, 10), r.pick([0, 0.4, 0.8])), () => r.int(1, most)) }
  },
  worst: (n) => ({ root: curtain(n) }),

  approaches: [
    {
      id: 'from-the-top',
      name: 'Look for the outermost strips row by row',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'For n strips, h of them below one another. Each search goes down from the top of a branch, up to h steps. Every strip ends at most two searches, so there are about 2 · n of them, but with h = 100,000 that makes billions of steps.',
      idea: [
        'Number the strips level by level and take them from the last to the first. Then both branches of a strip are finished before it is their turn. Note for each strip only how far it is glued from its parent, so that a branch can move as a whole without any work.',
        'For two branches begin in the row in which both begin. Look for the strip furthest right in the left branch and for the one furthest left in the right branch. The two tell how far apart the branches have to be. This stays so until one of the two strips ends, so jump to the row after that.',
        'To find the strip furthest right in a row, go down from the top of the branch: to the right child if its branch reaches down to this row, otherwise to the left one.',
      ],
      right: 'In each row the strips of a left branch lie left of those of the right branch beside it, so the way that keeps to the right finds the outermost one. Between two ends of strips the outermost ones do not change, so no row is forgotten. The largest distance asked for is enough for all rows, and one place less would break the row that asked for it.',
      use: 'When the tree is flat. For a few thousand strips it is quick enough, and it needs only one number for each strip.',
      views: { window: { type: 'grid', label: 'the window, each strip with its number', look: 'map' } },
      *steps({ root }) {
        const t = strips(root), { shift, place } = glued(t), { draw } = windowOf(t, place), branch = (v) => (v < 0 ? [] : [v, ...t.kids[v].flatMap(branch)])
        yield { at: 'number', say: `Number the ${some(t.n, 'strip')} level by level. Then go from the last to the first, so that both branches are finished before their parent.`, vars: {}, window: draw(range(0, t.n)) }
        for (let v = t.n - 1; v >= 0; v--) {
          const [l, r] = t.kids[v], shown = [...branch(l), ...branch(r)]
          if (l < 0 && r < 0) continue
          if (l < 0 || r < 0) { const k = Math.max(l, r); yield { at: 'glue', say: `Strip ${v} has only strip ${k}, a ${l < 0 ? 'right' : 'left'} child. That one is glued 1 place further ${l < 0 ? 'right' : 'left'}.`, vars: { v }, window: draw([v, ...shown], { now: [v], pair: [k] }) }; continue }
          let need = 2
          for (let row = t.bottom[v] + 1; row <= Math.min(t.deep[l], t.deep[r]);) {
            const [a, xa] = outermost(t, shift, l, row, 1), [b, xb] = outermost(t, shift, r, row, 0)
            need = Math.max(need, xa - xb + 2)
            yield { at: ['find', 'need'], say: `Branches of ${l} and ${r}, row ${row}: outermost are ${a}, at ${xa} from ${l}, and ${b}, at ${xb} from ${r}. They ask for ${xa} ${xb > 0 ? '-' : '+'} ${Math.abs(xb)} + 2 = ${xa - xb + 2}.`, vars: { v, row, need }, window: draw(shown, { now: [a, b] }) }
            row = Math.min(t.bottom[a], t.bottom[b]) + 1
          }
          yield { at: ['half', 'glue'], say: `The most asked for is ${need}${need % 2 ? `, so ${need + 1} to have a middle` : ''}. Strip ${l} goes ${Math.ceil(need / 2)} to the left of ${v}, strip ${r} as far to the right.`, vars: { v, need }, window: draw([v, ...shown], { now: [v], pair: [l, r] }) }
        }
        yield { at: 'add', say: 'Each strip only knows its distance from its parent. From the top down, add the place of the parent.', vars: {}, window: draw(range(0, t.n), { good: range(0, t.n) }) }
        return place
      },
      code: {
        python: `
def strip_places(root):
    strips, kids, bottom = [root], [], [root.value]
    for v, strip in enumerate(strips):                           #@ number
        kids.append([-1, -1])
        for side, child in enumerate((strip.left, strip.right)):
            if child:
                kids[v][side] = len(strips)
                strips.append(child)
                bottom.append(bottom[v] + child.value)
    deep, shift = bottom[:], [0] * len(strips)

    def find(v, row, side):
        # The outermost strip of a branch in one row, and how far it is from the top one.
        x = 0
        while bottom[v] < row:
            child = kids[v][side]
            v = child if child >= 0 and deep[child] >= row else kids[v][1 - side]
            x += shift[v]
        return v, x

    for v in range(len(strips) - 1, -1, -1):
        l, r = kids[v]
        half = 1
        if l >= 0 and r >= 0:
            need, row = 2, bottom[v] + 1
            while row <= min(deep[l], deep[r]):
                (a, xa), (b, xb) = find(l, row, 1), find(r, row, 0)   #@ find
                need = max(need, xa - xb + 2)                    #@ need
                row = min(bottom[a], bottom[b]) + 1
            half = (need + 1) // 2                               #@ half
        for child, x in ((l, -half), (r, half)):
            if child >= 0:
                shift[child] = x                                 #@ glue
                deep[v] = max(deep[v], deep[child])

    for v, two in enumerate(kids):
        for child in two:
            if child >= 0:
                shift[child] += shift[v]                         #@ add
    return shift
`,
        js: `
function stripPlaces(root) {
  const strips = [root], kids = [], bottom = [root.value];
  for (let v = 0; v < strips.length; v++) {                      //@ number
    kids.push([strips[v].left, strips[v].right].map((child) => {
      if (!child) return -1;
      bottom.push(bottom[v] + child.value);
      return strips.push(child) - 1;
    }));
  }
  const deep = [...bottom], shift = Array(strips.length).fill(0);

  // The outermost strip of a branch in one row, and how far it is from the top one.
  const find = (v, row, side) => {
    let x = 0;
    while (bottom[v] < row) {
      const child = kids[v][side];
      v = child >= 0 && deep[child] >= row ? child : kids[v][1 - side];
      x += shift[v];
    }
    return [v, x];
  };

  for (let v = strips.length - 1; v >= 0; v--) {
    const [l, r] = kids[v];
    let half = 1;
    if (l >= 0 && r >= 0) {
      let need = 2, row = bottom[v] + 1;
      while (row <= Math.min(deep[l], deep[r])) {
        const [a, xa] = find(l, row, 1), [b, xb] = find(r, row, 0);   //@ find
        need = Math.max(need, xa - xb + 2);                      //@ need
        row = Math.min(bottom[a], bottom[b]) + 1;
      }
      half = (need + 1) >> 1;                                    //@ half
    }
    for (const [child, x] of [[l, -half], [r, half]]) {
      if (child < 0) continue;
      shift[child] = x;                                          //@ glue
      deep[v] = Math.max(deep[v], deep[child]);
    }
  }

  kids.forEach((two, v) => {
    for (const child of two) if (child >= 0) shift[child] += shift[v];   //@ add
  });
  return shift;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] kids;
  static long[] bottom, deep;
  static int[] shift;
  static int x;

  static int[] stripPlaces(TreeNode root) {
    List<TreeNode> strips = new ArrayList<>(List.of(root));
    List<int[]> two = new ArrayList<>();
    for (int v = 0; v < strips.size(); v++) {                    //@ number
      two.add(new int[] {-1, -1});
      TreeNode[] below = {strips.get(v).left, strips.get(v).right};
      for (int side = 0; side < 2; side++) {
        if (below[side] == null) continue;
        two.get(v)[side] = strips.size();
        strips.add(below[side]);
      }
    }
    int n = strips.size();
    kids = two.toArray(new int[0][]);
    bottom = new long[n];
    shift = new int[n];
    for (int v = 0; v < n; v++) {
      bottom[v] += strips.get(v).value;
      for (int child : kids[v]) if (child >= 0) bottom[child] = bottom[v];
    }
    deep = bottom.clone();

    for (int v = n - 1; v >= 0; v--) {
      int l = kids[v][0], r = kids[v][1], half = 1;
      if (l >= 0 && r >= 0) {
        int need = 2;
        long row = bottom[v] + 1;
        while (row <= Math.min(deep[l], deep[r])) {
          int a = find(l, row, 1), xa = x, b = find(r, row, 0), xb = x;   //@ find
          need = Math.max(need, xa - xb + 2);                    //@ need
          row = Math.min(bottom[a], bottom[b]) + 1;
        }
        half = (need + 1) / 2;                                   //@ half
      }
      for (int side = 0; side < 2; side++) {
        int child = kids[v][side];
        if (child < 0) continue;
        shift[child] = side == 0 ? -half : half;                 //@ glue
        deep[v] = Math.max(deep[v], deep[child]);
      }
    }
    for (int v = 0; v < n; v++) {
      for (int child : kids[v]) if (child >= 0) shift[child] += shift[v];   //@ add
    }
    return shift;
  }

  // The outermost strip of a branch in one row. How far it is from the top one goes into x.
  static int find(int v, long row, int side) {
    x = 0;
    while (bottom[v] < row) {
      int child = kids[v][side];
      v = child >= 0 && deep[child] >= row ? child : kids[v][1 - side];
      x += shift[v];
    }
    return v;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <utility>
#include <vector>
using namespace std;

vector<int> stripPlaces(TreeNode* root) {
  vector<TreeNode*> strips = {root};
  vector<array<int, 2>> kids;
  vector<long long> bottom = {root->value};
  for (int v = 0; v < (int)strips.size(); v++) {                 //@ number
    kids.push_back({-1, -1});
    TreeNode* below[2] = {strips[v]->left, strips[v]->right};
    for (int side = 0; side < 2; side++) {
      if (!below[side]) continue;
      kids[v][side] = strips.size();
      strips.push_back(below[side]);
      bottom.push_back(bottom[v] + below[side]->value);
    }
  }
  int n = strips.size();
  vector<long long> deep = bottom;
  vector<int> shift(n);

  // The outermost strip of a branch in one row, and how far it is from the top one.
  auto find = [&](int v, long long row, int side) {
    int x = 0;
    while (bottom[v] < row) {
      int child = kids[v][side];
      v = child >= 0 && deep[child] >= row ? child : kids[v][1 - side];
      x += shift[v];
    }
    return make_pair(v, x);
  };

  for (int v = n - 1; v >= 0; v--) {
    int l = kids[v][0], r = kids[v][1], half = 1;
    if (l >= 0 && r >= 0) {
      int need = 2;
      long long row = bottom[v] + 1;
      while (row <= min(deep[l], deep[r])) {
        auto [a, xa] = find(l, row, 1);                          //@ find
        auto [b, xb] = find(r, row, 0);                          //@ find
        need = max(need, xa - xb + 2);                           //@ need
        row = min(bottom[a], bottom[b]) + 1;
      }
      half = (need + 1) / 2;                                     //@ half
    }
    for (int side = 0; side < 2; side++) {
      int child = kids[v][side];
      if (child < 0) continue;
      shift[child] = side == 0 ? -half : half;                   //@ glue
      deep[v] = max(deep[v], deep[child]);
    }
  }
  for (int v = 0; v < n; v++) {
    for (int child : kids[v]) if (child >= 0) shift[child] += shift[v];   //@ add
  }
  return shift;
}
`,
      },
    },
    {
      id: 'outlines-with-arrows',
      name: 'Outlines sewn together with arrows',
      time: 'O(n)', space: 'O(n)',
      cost: 'A walk ends where the shorter branch ends. Every strip that one of the two fingers leaves behind is then covered by the other branch and never on this outline again. So all walks together take at most about 2 · n steps, 400,000 for the largest window.',
      idea: [
        'The two edges that face each other are all that counts. So keep the left and the right outline of each finished branch as a linked list: for every strip the one that follows further down on this outline, and how far to the side it lies.',
        'Two fingers walk down the right outline of the left branch and the left outline of the right one. Compare the two strips, then move the finger whose strip ends first, or both. When one of them has nowhere to go, its branch is over.',
        'Below that the longer branch is alone, and its outline is the outline of the whole. So lay an arrow: from the last strip of the shorter branch to the strip at which the finger of the longer one has arrived. This sews the two lists together in one step, and no later walk has to search.',
      ],
      right: 'In the rows both branches have, the whole has the left outline of the left branch and the right outline of the right one. In the rows below, both outlines are those of the longer branch. The arrow makes the list say exactly that. Each strip lies on an outline in one stretch of rows, so one arrow for each outline is enough and never has to be changed. Distances are noted from strip to strip, so they stay right when a branch moves as a whole.',
      use: 'To draw large trees, such as family trees or folders with boxes of different heights. The same arrows help wherever lists end at different places and go on together.',
      views: { window: { type: 'grid', label: 'the window, with arrows between outlines', look: 'map' } },
      *steps({ root }) {
        const t = strips(root), { place } = glued(t), { draw } = windowOf(t, place), { kids, bottom, n } = t, branch = (v) => (v < 0 ? [] : [v, ...kids[v].flatMap(branch)])
        const zeros = () => Array(n).fill(0), low = [zeros().fill(-1), zeros().fill(-1)], step = [zeros(), zeros()], end = [range(0, n), range(0, n)], far = [zeros(), zeros()], shift = zeros()
        // The arrows on both outlines of the branches shown, without those from a parent to its child.
        const arrows = (...tops) => { const list = []; for (const top of tops) for (const s of [0, 1]) for (let x = top; low[s][x] >= 0; x = low[s][x]) if (!kids[x].includes(low[s][x]) && !list.some(([a, b]) => a === x && b === low[s][x])) list.push([x, low[s][x]]); return list }
        yield { at: 'number', say: `Number the ${some(n, 'strip')}, then go from the last to the first. A strip without children is its own outline, left and right.`, vars: {}, window: draw(range(0, n)) }
        for (let v = n - 1; v >= 0; v--) {
          const [l, r] = kids[v], shown = [...branch(l), ...branch(r)]
          if (l < 0 && r < 0) continue
          let half = 1, need = 2, deepL = l < 0 ? r : l, deepR = r < 0 ? l : r, say = `Strip ${v} has only strip ${Math.max(l, r)}, a ${l < 0 ? 'right' : 'left'} child. Both outlines of ${v} go on with it, 1 place further ${l < 0 ? 'right' : 'left'}.`
          const at = []
          if (l >= 0 && r >= 0) {
            let a = l, b = r, xa = 0, xb = 0, c, d, sewn = ''
            for (;;) {
              need = Math.max(need, xa - xb + 2)
              yield { at: [a === l && b === r ? 'start' : 'down', 'need'], say: `${a === l && b === r ? `Branches of ${l} and ${r}: the fingers begin at their tops` : `${sewn}The fingers are on ${a}, at ${xa} from ${l}, and on ${b}, at ${xb} from ${r}`}. That asks for ${xa} ${xb > 0 ? '-' : '+'} ${Math.abs(xb)} + 2 = ${xa - xb + 2}.`, vars: { v, need }, window: draw(shown, { now: [a, b] }, arrows(l, r)) }
              const row = Math.min(bottom[a], bottom[b])
              c = bottom[a] > row ? a : low[1][a]
              d = bottom[b] > row ? b : low[0][b]
              if (c < 0 || d < 0) break
              sewn = c !== a && !kids[a].includes(c) ? `An arrow leads from ${a} to ${c}. ` : d !== b && !kids[b].includes(d) ? `An arrow leads from ${b} to ${d}. ` : ''
              if (c !== a) xa += step[1][a]
              if (d !== b) xb += step[0][b]
              a = c; b = d
            }
            half = Math.ceil(need / 2)
            say = `${need}${need % 2 ? ` is odd, so ${need + 1}` : ''} places apart, and ${v} in the middle. `
            at.push('half')
            if (c >= 0) { const e = end[1][r]; low[1][e] = c; step[1][e] = xa + (c === a ? 0 : step[1][a]) - far[1][r] - 2 * half; deepR = l; at.push('left-longer'); say += `The left branch goes on below the right one, so the right outline gets an arrow from ${e} to ${c}.` } else if (d >= 0) { const e = end[0][l]; low[0][e] = d; step[0][e] = xb + (d === b ? 0 : step[0][b]) - far[0][l] + 2 * half; deepL = r; at.push('right-longer'); say += `The right branch goes on below the left one, so the left outline gets an arrow from ${e} to ${d}.` } else say += 'Both branches end in the same row, so no arrow is needed.'
          }
          if (l >= 0) shift[l] = -half
          if (r >= 0) shift[r] = half
          low[0][v] = l < 0 ? r : l; low[1][v] = r < 0 ? l : r
          for (const s of [0, 1]) step[s][v] = shift[low[s][v]]
          end[0][v] = end[0][deepL]; far[0][v] = far[0][deepL] + shift[deepL]
          end[1][v] = end[1][deepR]; far[1][v] = far[1][deepR] + shift[deepR]
          yield { at: [...at, ...(l >= 0 ? ['glue-left'] : []), ...(r >= 0 ? ['glue-right'] : []), 'outline'], say, vars: at.length ? { v, need } : { v }, window: draw([v, ...shown], { now: [v], pair: [l, r].filter((k) => k >= 0) }, arrows(v)) }
        }
        for (let v = 0; v < n; v++) for (const k of kids[v]) if (k >= 0) shift[k] += shift[v]
        yield { at: 'add', say: 'From the top down each strip adds the place of its parent to its own distance. These are the places asked for.', vars: {}, window: draw(range(0, n), { good: range(0, n) }, []) }
        return shift
      },
      code: {
        python: `
def strip_places(root):
    strips, left, right, bottom = [root], [], [], [root.value]
    for v, strip in enumerate(strips):                           #@ number
        for child, side in ((strip.left, left), (strip.right, right)):
            side.append(len(strips) if child else -1)
            if child:
                strips.append(child)
                bottom.append(bottom[v] + child.value)
    n = len(strips)
    shift = [0] * n
    # Left and right outline of the branch below v. low: the strip that follows v,
    # step: how far to the side that is. end: the last strip, far: how far that is from v.
    low_l, low_r, step_l, step_r = [-1] * n, [-1] * n, [0] * n, [0] * n
    end_l, end_r, far_l, far_r = [*range(n)], [*range(n)], [0] * n, [0] * n

    for v in range(n - 1, -1, -1):
        l, r, half = left[v], right[v], 1
        if l < 0 and r < 0:
            continue
        deep_l, deep_r = (r if l < 0 else l), (l if r < 0 else r)
        if l >= 0 and r >= 0:
            a, b, xa, xb, need = l, r, 0, 0, 2                   #@ start
            while True:
                need = max(need, xa - xb + 2)                    #@ need
                row = min(bottom[a], bottom[b])
                c = a if bottom[a] > row else low_r[a]
                d = b if bottom[b] > row else low_l[b]
                if c < 0 or d < 0:
                    break
                xa += step_r[a] if c != a else 0                 #@ down
                xb += step_l[b] if d != b else 0                 #@ down
                a, b = c, d                                      #@ down
            half = (need + 1) // 2                               #@ half
            if c >= 0:
                last, deep_r = end_r[r], l
                low_r[last] = c                                  #@ left-longer
                xa += step_r[a] if c != a else 0
                step_r[last] = xa - half - (far_r[r] + half)     #@ left-longer
            elif d >= 0:
                last, deep_l = end_l[l], r
                low_l[last] = d                                  #@ right-longer
                xb += step_l[b] if d != b else 0
                step_l[last] = xb + half - (far_l[l] - half)     #@ right-longer
        if l >= 0:
            shift[l] = -half                                     #@ glue-left
        if r >= 0:
            shift[r] = half                                      #@ glue-right
        low_l[v], low_r[v] = (r if l < 0 else l), (l if r < 0 else r)   #@ outline
        step_l[v], step_r[v] = shift[low_l[v]], shift[low_r[v]]  #@ outline
        end_l[v], far_l[v] = end_l[deep_l], far_l[deep_l] + shift[deep_l]   #@ outline
        end_r[v], far_r[v] = end_r[deep_r], far_r[deep_r] + shift[deep_r]   #@ outline

    for v in range(n):
        for child in (left[v], right[v]):
            if child >= 0:
                shift[child] += shift[v]                         #@ add
    return shift
`,
        js: `
function stripPlaces(root) {
  const strips = [root], left = [], right = [], bottom = [root.value];
  const number = (child, v) => {
    if (!child) return -1;
    bottom.push(bottom[v] + child.value);
    return strips.push(child) - 1;
  };
  for (let v = 0; v < strips.length; v++) {                      //@ number
    left.push(number(strips[v].left, v));
    right.push(number(strips[v].right, v));
  }
  const n = strips.length, zeros = () => new Int32Array(n), shift = zeros();
  // Left and right outline of the branch below v. low: the strip that follows v,
  // step: how far to the side that is. end: the last strip, far: how far that is from v.
  const lowL = zeros().fill(-1), lowR = zeros().fill(-1), stepL = zeros(), stepR = zeros();
  const endL = zeros().map((_, v) => v), endR = endL.slice();
  const farL = zeros(), farR = zeros();

  for (let v = n - 1; v >= 0; v--) {
    const l = left[v], r = right[v];
    if (l < 0 && r < 0) continue;
    let half = 1, deepL = l < 0 ? r : l, deepR = r < 0 ? l : r;
    if (l >= 0 && r >= 0) {
      let a = l, b = r, xa = 0, xb = 0, need = 2, c, d;          //@ start
      for (;;) {
        need = Math.max(need, xa - xb + 2);                      //@ need
        const row = Math.min(bottom[a], bottom[b]);
        c = bottom[a] > row ? a : lowR[a];
        d = bottom[b] > row ? b : lowL[b];
        if (c < 0 || d < 0) break;
        if (c !== a) xa += stepR[a];                             //@ down
        if (d !== b) xb += stepL[b];                             //@ down
        a = c;                                                   //@ down
        b = d;                                                   //@ down
      }
      half = (need + 1) >> 1;                                    //@ half
      if (c >= 0) {
        const last = endR[r];
        lowR[last] = c;                                          //@ left-longer
        if (c !== a) xa += stepR[a];
        stepR[last] = xa - half - (farR[r] + half);              //@ left-longer
        deepR = l;
      } else if (d >= 0) {
        const last = endL[l];
        lowL[last] = d;                                          //@ right-longer
        if (d !== b) xb += stepL[b];
        stepL[last] = xb + half - (farL[l] - half);              //@ right-longer
        deepL = r;
      }
    }
    if (l >= 0) shift[l] = -half;                                //@ glue-left
    if (r >= 0) shift[r] = half;                                 //@ glue-right
    lowL[v] = l < 0 ? r : l;                                     //@ outline
    lowR[v] = r < 0 ? l : r;                                     //@ outline
    stepL[v] = shift[lowL[v]];                                   //@ outline
    stepR[v] = shift[lowR[v]];                                   //@ outline
    endL[v] = endL[deepL];                                       //@ outline
    endR[v] = endR[deepR];                                       //@ outline
    farL[v] = farL[deepL] + shift[deepL];                        //@ outline
    farR[v] = farR[deepR] + shift[deepR];                        //@ outline
  }

  for (let v = 0; v < n; v++) {
    for (const child of [left[v], right[v]]) if (child >= 0) shift[child] += shift[v];   //@ add
  }
  return Array.from(shift);
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] stripPlaces(TreeNode root) {
    List<TreeNode> strips = new ArrayList<>(List.of(root));
    for (int v = 0; v < strips.size(); v++) {
      TreeNode strip = strips.get(v);
      if (strip.left != null) strips.add(strip.left);
      if (strip.right != null) strips.add(strip.right);
    }
    int n = strips.size(), count = 1;
    int[] left = new int[n], right = new int[n], shift = new int[n];
    long[] bottom = new long[n];
    // Left and right outline of the branch below v. low: the strip that follows v,
    // step: how far to the side that is. end: the last strip, far: how far that is from v.
    int[] lowL = new int[n], lowR = new int[n], stepL = new int[n], stepR = new int[n];
    int[] endL = new int[n], endR = new int[n], farL = new int[n], farR = new int[n];
    for (int v = 0; v < n; v++) {                                //@ number
      left[v] = strips.get(v).left == null ? -1 : count++;
      right[v] = strips.get(v).right == null ? -1 : count++;
      bottom[v] += strips.get(v).value;
      if (left[v] >= 0) bottom[left[v]] = bottom[v];
      if (right[v] >= 0) bottom[right[v]] = bottom[v];
      lowL[v] = lowR[v] = -1;
      endL[v] = endR[v] = v;
    }

    for (int v = n - 1; v >= 0; v--) {
      int l = left[v], r = right[v], half = 1;
      if (l < 0 && r < 0) continue;
      int deepL = l < 0 ? r : l, deepR = r < 0 ? l : r;
      if (l >= 0 && r >= 0) {
        int a = l, b = r, xa = 0, xb = 0, need = 2, c, d;        //@ start
        while (true) {
          need = Math.max(need, xa - xb + 2);                    //@ need
          long row = Math.min(bottom[a], bottom[b]);
          c = bottom[a] > row ? a : lowR[a];
          d = bottom[b] > row ? b : lowL[b];
          if (c < 0 || d < 0) break;
          if (c != a) xa += stepR[a];                            //@ down
          if (d != b) xb += stepL[b];                            //@ down
          a = c;                                                 //@ down
          b = d;                                                 //@ down
        }
        half = (need + 1) / 2;                                   //@ half
        if (c >= 0) {
          int last = endR[r];
          lowR[last] = c;                                        //@ left-longer
          if (c != a) xa += stepR[a];
          stepR[last] = xa - half - (farR[r] + half);            //@ left-longer
          deepR = l;
        } else if (d >= 0) {
          int last = endL[l];
          lowL[last] = d;                                        //@ right-longer
          if (d != b) xb += stepL[b];
          stepL[last] = xb + half - (farL[l] - half);            //@ right-longer
          deepL = r;
        }
      }
      if (l >= 0) shift[l] = -half;                              //@ glue-left
      if (r >= 0) shift[r] = half;                               //@ glue-right
      lowL[v] = l < 0 ? r : l;                                   //@ outline
      lowR[v] = r < 0 ? l : r;                                   //@ outline
      stepL[v] = shift[lowL[v]];                                 //@ outline
      stepR[v] = shift[lowR[v]];                                 //@ outline
      endL[v] = endL[deepL];                                     //@ outline
      endR[v] = endR[deepR];                                     //@ outline
      farL[v] = farL[deepL] + shift[deepL];                      //@ outline
      farR[v] = farR[deepR] + shift[deepR];                      //@ outline
    }
    for (int v = 0; v < n; v++) {
      if (left[v] >= 0) shift[left[v]] += shift[v];              //@ add
      if (right[v] >= 0) shift[right[v]] += shift[v];            //@ add
    }
    return shift;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> stripPlaces(TreeNode* root) {
  vector<TreeNode*> strips = {root};
  vector<int> left, right;
  vector<long long> bottom = {root->value};
  auto number = [&](TreeNode* child, int v) {
    if (!child) return -1;
    bottom.push_back(bottom[v] + child->value);
    strips.push_back(child);
    return (int)strips.size() - 1;
  };
  for (int v = 0; v < (int)strips.size(); v++) {                 //@ number
    left.push_back(number(strips[v]->left, v));
    right.push_back(number(strips[v]->right, v));
  }
  int n = strips.size();
  // Left and right outline of the branch below v. low: the strip that follows v,
  // step: how far to the side that is. end: the last strip, far: how far that is from v.
  vector<int> lowL(n, -1), lowR(n, -1), stepL(n), stepR(n);
  vector<int> endL(n), farL(n), farR(n), shift(n);
  iota(endL.begin(), endL.end(), 0);
  vector<int> endR = endL;

  for (int v = n - 1; v >= 0; v--) {
    int l = left[v], r = right[v], half = 1;
    if (l < 0 && r < 0) continue;
    int deepL = l < 0 ? r : l, deepR = r < 0 ? l : r;
    if (l >= 0 && r >= 0) {
      int a = l, b = r, xa = 0, xb = 0, need = 2, c, d;          //@ start
      while (true) {
        need = max(need, xa - xb + 2);                           //@ need
        long long row = min(bottom[a], bottom[b]);
        c = bottom[a] > row ? a : lowR[a];
        d = bottom[b] > row ? b : lowL[b];
        if (c < 0 || d < 0) break;
        if (c != a) xa += stepR[a];                              //@ down
        if (d != b) xb += stepL[b];                              //@ down
        a = c;                                                   //@ down
        b = d;                                                   //@ down
      }
      half = (need + 1) / 2;                                     //@ half
      if (c >= 0) {
        int last = endR[r];
        lowR[last] = c;                                          //@ left-longer
        if (c != a) xa += stepR[a];
        stepR[last] = xa - half - (farR[r] + half);              //@ left-longer
        deepR = l;
      } else if (d >= 0) {
        int last = endL[l];
        lowL[last] = d;                                          //@ right-longer
        if (d != b) xb += stepL[b];
        stepL[last] = xb + half - (farL[l] - half);              //@ right-longer
        deepL = r;
      }
    }
    if (l >= 0) shift[l] = -half;                                //@ glue-left
    if (r >= 0) shift[r] = half;                                 //@ glue-right
    lowL[v] = l < 0 ? r : l;                                     //@ outline
    lowR[v] = r < 0 ? l : r;                                     //@ outline
    stepL[v] = shift[lowL[v]];                                   //@ outline
    stepR[v] = shift[lowR[v]];                                   //@ outline
    endL[v] = endL[deepL];                                       //@ outline
    endR[v] = endR[deepR];                                       //@ outline
    farL[v] = farL[deepL] + shift[deepL];                        //@ outline
    farR[v] = farR[deepR] + shift[deepR];                        //@ outline
  }
  for (int v = 0; v < n; v++) {
    for (int child : {left[v], right[v]}) if (child >= 0) shift[child] += shift[v];   //@ add
  }
  return shift;
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Forgets the longer branch behind the shorter one', js: flaw(['lower[1][e] = lowA;', ''], ['lower[0][e] = lowB;', '']) },
    { name: 'Looks only at the first row of both branches', js: flaw(['Math.max(need, xa - xb + 2)', '2']) },
    { name: 'Rounds an odd distance down', js: flaw(['(need + 1) >> 1', 'need >> 1']) },
    { name: 'Goes down strip by strip on both sides', js: flaw(['bottom[a] === row ? lower[1][a] : a', 'lower[1][a]'], ['bottom[b] === row ? lower[0][b] : b', 'lower[0][b]']) },
    { name: 'Lays the arrow to the strip after the right one', js: flaw(['lower[1][e] = lowA;', 'lower[1][e] = lowA === a ? lower[1][a] : lowA;'], ['(lowA === a ? 0 : step[1][a])', 'step[1][a]'], ['lower[0][e] = lowB;', 'lower[0][e] = lowB === b ? lower[0][b] : lowB;'], ['(lowB === b ? 0 : step[0][b])', 'step[0][b]']) },
    { name: 'Counts the rows in 32 bits', js: flaw(['bottom[parent] + child.value', '(bottom[parent] + child.value) | 0']), why: 'It goes wrong only in a window of more than two billion rows, and in both branches. That takes strips nearly as long and as many as allowed.' },
    { name: 'Forgets that the branches have moved', js: flaw([' - 2 * half', ''], [' + 2 * half', '']) },
    {
      name: 'Keeps the whole widths apart',
      js: `
function stripPlaces(root) {
  const strips = [root], kids = [];
  for (const t of strips) kids.push([t.left, t.right].map((k) => (k ? strips.push(k) - 1 : -1)));
  const low = strips.map(() => 0), high = strips.map(() => 0), shift = strips.map(() => 0);
  for (let v = strips.length - 1; v >= 0; v--) {
    const [l, r] = kids[v], half = l >= 0 && r >= 0 ? Math.ceil((high[l] - low[r] + 2) / 2) : 1;
    for (const [k, x] of [[l, -half], [r, half]]) if (k >= 0) { shift[k] = x; low[v] = Math.min(low[v], low[k] + x); high[v] = Math.max(high[v], high[k] + x); }
  }
  kids.forEach((two, v) => { for (const k of two) if (k >= 0) shift[k] += shift[v]; });
  return shift;
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving up the outline where the shorter branch ends', text: 'Behind a short branch the longer one still sticks out further down. If the outline stops there, the next branch is pushed into it. The arrow from the last strip of the shorter one keeps the outline whole.', wrong: 'Forgets the longer branch behind the shorter one', shows: { root: [1, 2, 2, 3, null, 1, 3, null, 2, null, null, 1, null, null, null, 3] } },
    { title: 'Moving both fingers each time', text: 'One strip can hang beside ten others. Only the finger whose strip ends first may move on. If both do, a long strip is compared with a single short one, and the others are passed unseen.', wrong: 'Goes down strip by strip on both sides', shows: { root: [1, 6, 1, null, null, 1, null, 1, null, 1] } },
    { title: 'Measuring the arrow before the branches have moved', text: 'The fingers count from the tops of the two branches. But the arrow leads from one branch to the other, and these tops are now a whole distance apart. So this distance belongs into the length of the arrow.', wrong: 'Forgets that the branches have moved', shows: { root: [1, 2, 2, 3, null, 1, 3, null, 2, null, null, 1, null, null, null, 3] } },
    { title: 'Rounding an odd distance down', text: 'A parent in the middle needs an even distance between its children. Taking the half of 3 and cutting it off gives 2 places instead of 4, and two strips come too close. Round up.', wrong: 'Rounds an odd distance down', shows: { root: [1, 1, 2, null, 1] } },
  ],
  questions: [
    { q: 'Is this the narrowest window there is for the tree?', a: 'Not always. Each pair of branches is pushed together as far as possible without looking at the rest. Sometimes a branch that is a little wider further down would fit better into a gap above it. Finding the narrowest drawing of all is a much harder problem.' },
    { q: 'Why are no strips below the shorter branch visited?', a: 'Because nothing in those rows can come too close: only one branch has paper there. The walk stops, and the arrow makes sure that the outline of the longer one is still known.' },
    { q: 'What changes if the strips have different widths?', a: 'Only the distance that two strips ask for: half the width of each one and the gap between them, instead of always 2. Outlines and arrows stay as they are.' },
    { q: 'What if a strip can have any number of children?', a: 'Then push in one branch after the other, from left to right. The left outline of the next branch walks beside the common right outline of all those before it. If a large branch leaves too much room between small ones, spread them out evenly afterwards.' },
    { q: 'Could the arrows stand in the empty child fields of the tree?', a: 'In the older form of this method they do, because the last strip of an outline has no children. But then the tree has to be cleaned up again at the end. Separate lists cost some memory and leave the input alone.' },
  ],
  related: ['columns-of-a-tree', 'widest-level-of-a-tree', 'arrows-to-the-right-neighbour'],
}
