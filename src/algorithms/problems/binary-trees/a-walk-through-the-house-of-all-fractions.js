const TOP = 1e9
const stairs = (n) => `${n} ${n === 1 ? 'staircase' : 'staircases'}`
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a }
const sum = (list) => list.reduce((a, b) => a + b, 0)
const name = ([p, q]) => `${p}/${q}`
/** How often the way from the top to p/q goes right, left, right and so on. */
function runsTo(p, q) { const out = []; while (q) { out.push(Math.floor(p / q)); [p, q] = [q, p % q] } out[out.length - 1]--; return out }
/** The room after `steps` staircases of a way, with its two neighbours. */
function roomAt(runs, steps = Infinity) {
  let [lp, lq, rp, rq] = [0, 1, 1, 0]
  runs.forEach((run, i) => { const t = Math.min(run, steps); steps -= t; if (i % 2) { rp += t * lp; rq += t * lq } else { lp += t * rp; lq += t * rq } })
  return [lp + rp, lq + rq]
}
function together(up, down) { let n = 0; for (let i = 0; i < Math.min(up.length, down.length); i++) { n += Math.min(up[i], down[i]); if (up[i] !== down[i]) break } return n }
/** Everything about one walk. */
function plan([a, b, c, d, k]) {
  const up = runsTo(a, b), down = runsTo(c, d), shared = together(up, down), climb = sum(up) - shared, back = k <= climb
  const depth = back ? sum(up) - k : Math.min(sum(down), shared + k - climb)
  return { up, down, shared, climb, back, depth, left: back ? 0 : k - climb, room: roomAt(back ? up : down, depth), part: roomAt(up, shared) }
}
/** The part of the house that a walk needs, as a tree. On long ways only the rooms at which something happens, each with its floor. */
function house([a, b, c, d], { up, down, shared, back, depth }, extra = []) {
  const long = Math.max(sum(up), sum(down)) > 6, top = { room: [1, 1], floor: 0, kids: [] }
  for (const [runs, ends] of [[up, back], [down, !back]]) {
    const last = sum(runs), floors = new Set([0, shared, last])
    if (ends) floors.add(depth)
    let at = 0
    for (const run of runs) { if (long) floors.add(at += run); else for (let i = 0; i < run; i++) floors.add(++at) }
    let node = top
    for (const floor of [...floors].filter((f) => f > 0 && f <= last).sort((x, y) => x - y)) {
      const room = roomAt(runs, floor), side = room[0] * node.room[1] > node.room[0] * room[1] ? 1 : 0
      node = node.kids[side] ??= { room, floor, kids: [] }
    }
  }
  for (const [parent, room] of extra) { const line = [top]; for (const t of line) { if (name(t.room) === parent) t.kids[room[0] * t.room[1] > t.room[0] * room[1] ? 1 : 0] ??= { room, floor: t.floor + 1, kids: [] }; line.push(...t.kids.filter(Boolean)) } }
  const cells = [], places = new Map(), notes = {}, line = [top]
  for (const t of line) { if (!t) { cells.push(null); continue } places.set(name(t.room), cells.length); if (long) notes[cells.length] = `floor ${t.floor}`; cells.push(name(t.room)); line.push(t.kids[0], t.kids[1]) }
  while (cells.at(-1) === null) cells.pop()
  // The rooms shown on the way from one floor to another.
  const on = (runs, low, high) => { const out = []; for (let t = top; t;) { if (t.floor >= low && t.floor <= high) out.push(places.get(name(t.room))); const way = name(roomAt(runs)); t = t.kids.find((k) => k && reaches(k, way)) } return out }
  const reaches = (t, way) => name(t.room) === way || t.kids.some((k) => k && reaches(k, way))
  return { cells, notes, at: (room) => places.get(name(room)), up: (low = 0, high = Infinity) => on(up, low, high), down: (low = 0, high = Infinity) => on(down, low, high) }
}
// A fraction by chance in lowest terms, with numbers up to `most`.
function any(r, most) { const p = r.int(1, most), q = r.int(1, most), g = gcd(p, q); return [p / g, q / g] }

const quick = `
function rooms(walks) {
  const runs = (p, q) => { const out = []; while (q) { out.push(Math.floor(p / q)); [p, q] = [q, p % q]; } out[out.length - 1] -= 1; return out; };
  const total = (list) => list.reduce((a, b) => a + b, 0);
  const room = (way, steps) => {
    let lp = 0, lq = 1, rp = 1, rq = 0;
    way.forEach((run, i) => {
      const t = Math.min(run, steps);
      steps -= t;
      if (i % 2) { rp += t * lp; rq += t * lq; } else { lp += t * rp; lq += t * rq; }
    });
    return [lp + rp, lq + rq];
  };
  return walks.map(([a, b, c, d, k]) => {
    const up = runs(a, b), down = runs(c, d);
    let shared = 0;
    for (let i = 0; i < up.length && i < down.length; i++) {
      shared += Math.min(up[i], down[i]);
      if (up[i] !== down[i]) break;
    }
    const climb = total(up) - shared;
    return k <= climb ? room(up, shared + climb - k) : room(down, shared + k - climb);
  });
}
`
// The quick solution, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), quick)

export default {
  rank: 12033,
  title: 'A walk through the house of all fractions',
  known: ['Stern-Brocot tree', 'k-th node on the path between two fractions'],
  also: ['where two fractions part in the tree of all fractions', 'lowest common ancestor in the Stern-Brocot tree', 'mediants and continued fractions', 'walk in an endless search tree'],
  level: 'very hard',
  sections: ['numbers', 'number-theory'],
  parts: { 'binary-trees': 'ancestors-and-distances', numbers: 'divisors-and-gcd', 'number-theory': 'gcd-and-inverse' },
  tags: ['tree', 'maths', 'lowest common ancestor'],
  topics: ['trees'],
  about: 'A house has a room for every fraction, some of them a billion floors down. Where does somebody stand after k staircases on the way between two?',

  task: [
    'An endless house has one room for each positive fraction. At the top is room 1/1. From every room one staircase leads down to the left, to a smaller fraction, and one down to the right, to a larger one.',
    'To number a new room, take the two rooms above it, on any floor, whose fractions are nearest to it, one smaller and one larger. Add their tops and add their bottoms. Where no smaller one is above, take 0/1, and where no larger one is, 1/0. So below 1/1 are 1/2 and 2/1, and below 1/2 are 1/3 and 2/3. Every fraction occurs once, in lowest terms.',
    'You get `walks`. In the walk `[a, b, c, d, k]` somebody starts in room a/b and takes the shortest way to room c/d, up or down one staircase at a time. Return for each walk the room after `k` staircases, as `[top, bottom]`. If the way is shorter than that, the walk ends in c/d.',
  ],
  call: {
    name: 'rooms',
    takes: { walks: { type: 'int[][]', label: 'Walks: a, b, c, d, k', min: 0, max: 2 * TOP, least: 1, upTo: 50000, most: 3 } },
    gives: 'int[][]',
    valid({ walks }) {
      for (const walk of walks) {
        if (walk.length !== 5) return 'Each walk has five numbers: a, b, c, d and k.'
        const [a, b, c, d] = walk
        if (Math.min(a, b, c, d) < 1 || Math.max(a, b, c, d) > TOP) return 'The tops and bottoms go from 1 to 1,000,000,000.'
        if (gcd(a, b) > 1) return `${a}/${b} is not in lowest terms.`
        if (gcd(c, d) > 1) return `${c}/${d} is not in lowest terms.`
      }
    },
  },
  examples: [
    { in: { walks: [[2, 7, 5, 7, 5], [8, 5, 5, 2, 2]] }, out: [[3, 4], [3, 2]], why: 'The first way is 2/7, 1/4, 1/3, 1/2, 2/3, 3/4, 5/7. After 5 staircases it has gone over its highest room 1/2 and is in 3/4. The second one goes up 8/5, 5/3, 3/2, 2/1 and then down. After 2 staircases it is still on the way up, in 3/2.' },
    { in: { walks: [[1, 2, 3, 5, 9], [3, 5, 1, 2, 0]] }, out: [[3, 5], [3, 5]], why: 'From 1/2 it goes only down: 2/3, 3/5. That is over after 2 staircases, so the walk stays in 3/5. The second walk has no time for a single staircase.' },
  ],
  limits: [
    { is: '1 to 50,000 walks', so: 'There is no time to go through a large part of the house for each walk.' },
    { is: 'Tops and bottoms from 1 to 1,000,000,000', so: 'Room 1/1,000,000,000 lies 999,999,999 floors below the top. Going there one staircase at a time takes too long.', met: ({ walks }) => walks.some((w) => w.slice(0, 4).includes(TOP)) },
    { is: 'k from 0 to 2,000,000,000', so: 'Added to the number of a floor, k can be too large for a 32-bit number.' },
  ],
  hints: [
    'Write down the way from the top to some fraction as letters, L and R. To 2/7 it is LLLR, to 5/7 it is LRRL. Where do the two part, and what does the walk between them look like?',
    'The letters come in runs. At 2/7 you go left as long as the bottom is larger than the top, and each time the top is taken off the bottom. Which well-known algorithm does many such subtractions at once?',
    'The quotients of Euclid are the lengths of the runs, only the last one is 1 too long. With the runs of both ways you know where they part and how far it is. Then build the room you need from the first runs of one of the two ways.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'a part of the house' } },
    *steps({ walks }) {
      const [first, second] = walks, one = plan(first), two = plan(second)
      const more = [['1/1', [2, 1]], ['1/2', [1, 3]], ['2/1', [3, 2]], ['2/1', [3, 1]], ['1/3', [2, 5]], ['2/3', [3, 5]]]
      const h = house(first, one, more), g = house(second, two, [['1/1', [1, 2]], ['1/2', [1, 3]], ['1/2', [2, 3]], ['3/2', [4, 3]]])
      const draw = (x, say, tone = {}) => ({ say, tree: { cells: x.cells, tone } })
      const at = (x, ...list) => list.map((p) => x.at(p))
      yield draw(h, 'The top of the house, and a few rooms further down. To the left the fractions get smaller, to the right larger.', { now: at(h, [1, 1]) })
      yield draw(h, 'Above 3/4 the nearest smaller one is 2/3, the nearest larger one 1/1. So it is 2 + 1 over 3 + 1.', { now: at(h, [3, 4]), pair: at(h, [2, 3], [1, 1]) })
      yield draw(h, 'The first walk leads from 2/7 to 5/7. It goes up to 1/2 and then down on the other side, 6 staircases in all.', { now: at(h, [2, 7], [5, 7]), pair: at(h, [1, 4], [1, 3], [1, 2], [2, 3], [3, 4]) })
      yield draw(h, 'Nobody has to go up to 1/1. The shortest way turns in 1/2, the lowest room that is above both.', { bad: at(h, [1, 1]), now: at(h, [1, 2]) })
      yield draw(h, 'After 5 staircases the walk has passed 1/4, 1/3, 1/2 and 2/3 and is in 3/4.', { good: at(h, [3, 4]), pair: at(h, [2, 7], [1, 4], [1, 3], [1, 2], [2, 3]) })
      yield draw(g, 'The second walk leads from 8/5 over 2/1 to 5/2. After 2 staircases it is still on the way up, in 3/2.', { good: at(g, [3, 2]), pair: at(g, [8, 5], [5, 3]), now: at(g, [5, 2]) })
    },
  },
  hidden: [
    { name: 'A single short walk', in: { walks: [[3, 7, 3, 8, 1]] }, breaks: 'Looking between the two by value. 3/7 and 3/8 both hang below 2/5, which lies between them.' },
    { name: 'At the top', in: { walks: [[1, 1, 1, 1, 3], [1, 1, 2, 1, 1], [3, 1, 1, 1, 1]] }, breaks: 'Mistakes at 1/1. The way there has no staircase at all, and the one to 2/1 a single one.', catches: ['Forgets that the last run is 1 too long'] },
    { name: 'One above the other', in: { walks: [[2, 3, 7, 10, 2], [7, 10, 2, 3, 2], [1, 5, 1, 2, 2]] }, breaks: 'Looking for a room above both. Here one of the two is the highest room of the way itself.', catches: ['Counts from the top on the way up'] },
    { name: 'Parted in the middle of a run', in: { walks: [[2, 9, 1, 9, 2], [9, 2, 7, 1, 4], [3, 10, 2, 13, 5]] }, breaks: 'Comparing only whole runs. Both ways go left several times, but one of them turns earlier.', catches: ['Counts only runs of the same length', 'Goes always over the top'] },
    { name: 'As far as the turning point', in: { walks: [[2, 7, 5, 7, 3], [8, 5, 5, 2, 3], [5, 7, 2, 7, 3]] }, breaks: 'Being off by one where the way turns. Each walk ends in the highest room of its way.', catches: ['Goes on comparing after the ways have parted', 'Counts from the top on the way up'] },
    { name: 'The way is over', in: { walks: [[3, 8, 5, 9, 2000000000], [1, 4, 4, 1, 7], [5, 3, 5, 3, 1]] }, breaks: 'Going on in the last direction when the second room is reached. Here k is larger than the way is long.', catches: ['Walks on after the end'] },
    { name: 'Equal runs after a different one', in: { walks: [[7, 16, 12, 17, 3], [16, 7, 17, 12, 4], [7, 16, 12, 17, 6]] }, breaks: 'Comparing runs after the ways have parted. Later ones look alike, but they are in other parts of the house.', catches: ['Goes on comparing after the ways have parted'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Small mistakes in the runs. The fractions have any shape, with about 17 runs on a way.', catches: ['Forgets that the last run is 1 too long', 'Counts from the top on the way up', 'Counts only runs of the same length'] },
    { name: 'Largest size, as far apart as can be', size: 50000, make: (r, n) => { const top = Math.min(TOP, n * 20000); return { walks: Array.from({ length: n }, (_, i) => { const x = top - r.int(0, Math.min(i, 9)), y = top - r.int(0, Math.min(i, 9)), k = i ? r.int(0, 2 * top) : 2 * top; return i % 2 ? [x, 1, 1, y, k] : [1, x, y, 1, k] }) } }, want: ({ walks }) => walks.map(([a, b, c, d, k]) => { const [x, y] = a === 1 ? [b, c] : [a, d], up = k <= x - 1, m = up ? x - k : Math.min(y, 1 + k - (x - 1)); return (a === 1) === up ? [1, m] : [m, 1] }), breaks: 'Going one staircase at a time. Each way is up to 1,999,999,998 staircases long.', catches: ['step-by-step', 'Counts from the top on the way up', 'Walks on after the end'] },
    { name: 'Largest numbers, a billion floors down', size: TOP, make: (r, top) => ({ walks: Array.from({ length: 12 }, (_, i) => { const x = Math.max(2, top - i); return i % 2 ? [x - 1, 1, x, 1, 2 * top] : [1, x, 1, x - 1, 2 * top] }) }), want: ({ walks }) => walks.map(([, , c, d]) => [c, d]), breaks: 'Adding k to the floor of the parting room in 32 bits. The sum is nearly 3 billion, though each way is a single staircase long.', catches: ['step-by-step', 'Adds k to a floor in 32 bits'] },
    { name: 'Largest size, deep below one room', size: 50000, make: (r, n) => { const most = Math.min(TOP, n * 20000); return { walks: Array.from({ length: n }, () => { const t = r.int(1, 3), m = Math.floor(most / (2 * t + 2)) - 9, x = m - r.int(0, 1000), y = m - r.int(0, 1000); return [...roomAt([t, x - 1, r.int(0, 1)]), ...roomAt([t, y - 1, 0]), r.int(0, r.chance(0.5) ? 1500 : 2 * most)] }) } }, breaks: 'Walking down to the turning point from the top. It lies hundreds of millions of floors down, in the middle of a run.', catches: ['step-by-step', 'Counts only runs of the same length', 'Adds k to a floor in 32 bits'] },
    { name: 'Largest size, a turn on every floor', size: 50000, make: (r, n) => { const way = () => { const top = Math.min(TOP, n * 20000); let p = 1, q = r.int(1, 2); while (p + q <= top) [p, q] = [p + q, p]; return r.chance(0.5) ? [p, q] : [q, p] }; return { walks: Array.from({ length: n }, () => [...way(), ...way(), r.int(0, 90)]) } }, breaks: 'Spending too much time on each run. These ways have more than 40 of them, the most there can be.', catches: ['Counts only runs of the same length', 'Counts from the top on the way up'] },
  ],
  random(r, n) {
    const most = n === undefined ? r.pick([4, 9, 20]) : Math.min(TOP, n * 20000)
    return { walks: Array.from({ length: n ?? r.int(1, 3) }, () => [...any(r, most), ...any(r, most), r.int(0, n === undefined ? 12 : 400)]) }
  },

  approaches: [
    {
      id: 'step-by-step',
      name: 'Go down every staircase',
      time: 'O(q · V)', space: 'O(q)', growth: false,
      cost: 'For q walks and numbers up to V. The way to 1/V has V - 1 staircases, and every one is taken. For 50,000 walks with numbers up to a billion that makes trillions of steps.',
      idea: [
        'To find a room from the top, compare top and bottom of its fraction. If the top is larger the room lies to the right, so go there and take the bottom off the top. Otherwise go left and take the top off the bottom. When both are equal you have arrived.',
        'Go down towards both rooms at once as long as both ways turn to the same side. Where they part is the highest room of the walk. Count the staircases from there down to the start: so many lead up first.',
        'If k is not larger than that, the walk ends above the start, so go from the parting room towards the start and stop k staircases before it. Otherwise go from there towards the other room with the staircases that are left.',
      ],
      right: 'The house is a search tree: everything below the left staircase is smaller, everything below the right one larger. So there is one way from the top to each room, and the shortest way between two rooms goes up to the last room their ways share and down again. Taking off one number from the other after each staircase gives the place of the room in the part of the house below, which looks like the whole house.',
      use: 'For small numbers, and to test a quicker solution.',
      views: { tree: { type: 'tree', label: 'the rooms of this walk' } },
      *steps({ walks }) {
        const out = []
        for (const walk of walks) {
          const p = plan(walk), h = house(walk, p), [a, b, c, d, k] = walk, { climb, shared, back, left } = p
          const draw = (at, say, tone, vars) => ({ at, say, vars, tree: { cells: h.cells, notes: h.notes, tone } })
          yield draw(shared ? 'together' : 'top', `From ${a}/${b} to ${c}/${d}, ${stairs(k)}. ${shared ? `From the top both ways share ${stairs(shared)}, down to ${name(p.part)}. There they part.` : 'The ways to the two rooms have nothing in common but the top.'}`, { kept: h.up(0, shared), now: [h.at([a, b]), h.at([c, d])] }, { k })
          yield draw(climb ? 'count' : [], climb ? `From ${name(p.part)} it is ${stairs(climb)} down to ${a}/${b}. So the walk begins with ${climb} up.` : `${a}/${b} itself is the parting room, so nothing leads up.`, { pair: h.up(shared, Infinity), now: [h.at(p.part)] }, { climb, k })
          yield back
            ? draw('back', `${k} is not more than ${climb}, so the walk ends before it turns: ${stairs(climb - k)} below ${name(p.part)}, in room ${name(p.room)}.`, { good: [h.at(p.room)], pair: h.up(p.depth + 1, Infinity) }, { climb, k })
            : draw('over', `${climb} of the ${stairs(k)} lead up. With the other ${left} it goes down towards ${c}/${d}${p.depth - shared < left ? ' and is there early' : ''}: room ${name(p.room)}.`, { good: [h.at(p.room)], pair: [...h.up(shared, Infinity), ...h.down(shared, p.depth - 1)] }, { climb, k })
          out.push(p.room)
        }
        return out
      },
      code: {
        python: `
def rooms(walks):
    return [walk(*row) for row in walks]


def walk(a, b, c, d, k):
    near = [0, 1, 1, 0]                                          #@ top
    while a != b and c != d and (a > b) == (c > d):
        right = a > b                                            #@ together
        down(near, right)                                        #@ together
        a, b = (a - b, b) if right else (a, b - a)
        c, d = (c - d, d) if right else (c, d - c)
    climb, p, q = 0, a, b
    while p != q:
        p, q = (p - q, q) if p > q else (p, q - p)
        climb += 1                                               #@ count
    if k <= climb:
        return go(near, a, b, climb - k)                         #@ back
    return go(near, c, d, k - climb)                             #@ over


def go(near, p, q, steps):
    while steps > 0 and p != q:
        down(near, p > q)
        p, q = (p - q, q) if p > q else (p, q - p)
        steps -= 1
    return [near[0] + near[2], near[1] + near[3]]


def down(near, right):
    # near: the nearest smaller fraction above, and the nearest larger one.
    side = 0 if right else 2
    near[side], near[side + 1] = near[0] + near[2], near[1] + near[3]
`,
        js: `
function rooms(walks) {
  return walks.map(([a, b, c, d, k]) => {
    const near = [0, 1, 1, 0];                                   //@ top
    while (a !== b && c !== d && (a > b) === (c > d)) {
      const right = a > b;                                       //@ together
      down(near, right);                                         //@ together
      if (right) { a -= b; c -= d; } else { b -= a; d -= c; }
    }
    let climb = 0, p = a, q = b;
    while (p !== q) {
      if (p > q) p -= q; else q -= p;
      climb++;                                                   //@ count
    }
    if (k <= climb) return go(near, a, b, climb - k);            //@ back
    return go(near, c, d, k - climb);                            //@ over
  });
}

function go(near, p, q, steps) {
  for (; steps > 0 && p !== q; steps--) {
    down(near, p > q);
    if (p > q) p -= q; else q -= p;
  }
  return [near[0] + near[2], near[1] + near[3]];
}

// near: the nearest smaller fraction above, and the nearest larger one.
function down(near, right) {
  const side = right ? 0 : 2, top = near[0] + near[2], bottom = near[1] + near[3];
  near[side] = top;
  near[side + 1] = bottom;
}
`,
        java: `
class Solution {
  static int[][] rooms(int[][] walks) {
    int[][] ends = new int[walks.length][];
    for (int i = 0; i < walks.length; i++) {
      int[] w = walks[i];
      ends[i] = walk(w[0], w[1], w[2], w[3], w[4]);
    }
    return ends;
  }

  static int[] walk(int a, int b, int c, int d, int k) {
    int[] near = {0, 1, 1, 0};                                   //@ top
    while (a != b && c != d && (a > b) == (c > d)) {
      boolean right = a > b;                                     //@ together
      down(near, right);                                         //@ together
      if (right) { a -= b; c -= d; } else { b -= a; d -= c; }
    }
    int climb = 0, p = a, q = b;
    while (p != q) {
      if (p > q) p -= q; else q -= p;
      climb++;                                                   //@ count
    }
    if (k <= climb) return go(near, a, b, climb - k);            //@ back
    return go(near, c, d, k - climb);                            //@ over
  }

  static int[] go(int[] near, int p, int q, int steps) {
    for (; steps > 0 && p != q; steps--) {
      down(near, p > q);
      if (p > q) p -= q; else q -= p;
    }
    return new int[] {near[0] + near[2], near[1] + near[3]};
  }

  // near: the nearest smaller fraction above, and the nearest larger one.
  static void down(int[] near, boolean right) {
    int side = right ? 0 : 2, top = near[0] + near[2], bottom = near[1] + near[3];
    near[side] = top;
    near[side + 1] = bottom;
  }
}
`,
        cpp: `
#include <array>
#include <vector>
using namespace std;

// near: the nearest smaller fraction above, and the nearest larger one.
void down(array<int, 4>& near, bool right) {
  int side = right ? 0 : 2, top = near[0] + near[2], bottom = near[1] + near[3];
  near[side] = top;
  near[side + 1] = bottom;
}

vector<int> go(array<int, 4> near, int p, int q, int steps) {
  for (; steps > 0 && p != q; steps--) {
    down(near, p > q);
    if (p > q) p -= q; else q -= p;
  }
  return {near[0] + near[2], near[1] + near[3]};
}

vector<int> walk(int a, int b, int c, int d, int k) {
  array<int, 4> near = {0, 1, 1, 0};                             //@ top
  while (a != b && c != d && (a > b) == (c > d)) {
    bool right = a > b;                                          //@ together
    down(near, right);                                           //@ together
    if (right) { a -= b; c -= d; } else { b -= a; d -= c; }
  }
  int climb = 0, p = a, q = b;
  while (p != q) {
    if (p > q) p -= q; else q -= p;
    climb++;                                                     //@ count
  }
  if (k <= climb) return go(near, a, b, climb - k);              //@ back
  return go(near, c, d, k - climb);                              //@ over
}

vector<vector<int>> rooms(vector<vector<int>>& walks) {
  vector<vector<int>> ends;
  for (auto& w : walks) ends.push_back(walk(w[0], w[1], w[2], w[3], w[4]));
  return ends;
}
`,
      },
    },
    {
      id: 'runs-of-euclid',
      name: 'Whole runs of staircases at once',
      time: 'O(q · log V)', space: 'O(q)', growth: false,
      cost: 'For q walks and numbers up to V. A way to a fraction with numbers up to a billion has at most 42 runs, however many staircases it has. Every walk takes two divisions with remainder and a few additions for each run.',
      idea: [
        'As long as the top is larger than the bottom you go right and take the bottom off. How often that works is the quotient, and what remains is the remainder. Then it goes left in the same way. So the quotients in the algorithm of Euclid are the lengths of the runs: right, left, right and so on. Only the last one is 1 too long, because you arrive when both numbers are 1 and not when one is 0.',
        'Compare the runs of both ways. Equal ones are shared. At the first two that differ the shorter one is shared as well, and then the ways part. The sum of the shared runs is the floor of the parting room. The sum of all runs of the start, less this floor, is the climb.',
        'Now it is known on which of the two ways the walk ends and on which floor. Build the room from the runs up to there: going right t times adds the nearest larger fraction t times to the nearest smaller one, going left the other way round.',
      ],
      right: 'A way from the top is given by its runs, and two ways are the same as far as their letters agree, which is the sum counted here. While you go right, the nearest larger fraction stays, and the room you leave becomes the nearest smaller one. So t steps add the larger one t times. Cutting the last run short leaves out the staircases below the floor asked for, and nothing else.',
      use: 'For any question about this tree: the simplest fraction between two others, distances, or the best approximation with a small bottom.',
      views: { tree: { type: 'tree', label: 'the rooms of this walk' }, runs: { type: 'grid', label: 'staircases in each run', look: 'table' } },
      *steps({ walks }) {
        const out = []
        for (const walk of walks) {
          const p = plan(walk), h = house(walk, p), [a, b, c, d, k] = walk, { up, down, climb, shared, back, left } = p
          const wide = Math.max(up.length, down.length), top = Array.from({ length: wide }, (_, i) => (i % 2 ? 'left' : 'right')), fill = (list) => [...list, ...Array(wide - list.length).fill('')]
          const draw = (at, say, tone, marks, vars) => ({ at, say, vars, tree: { cells: h.cells, notes: h.notes, tone }, runs: { rows: [fill(up), fill(down)], top, left: [`${a}/${b}`, `${c}/${d}`], tone: marks } })
          const all = (row, list) => list.map((_, i) => [row, i]), said = (list) => { const words = list.flatMap((run, i) => (run ? [`${run} ${i % 2 ? 'left' : 'right'}`] : [])); return words.length > 4 ? `${words.slice(0, 3).join(', ')} and ${words.length - 3} more` : words.join(', ') || 'no staircase' }
          yield draw('runs', `From ${a}/${b} to ${c}/${d}, ${stairs(k)}. Euclid, with 1 off at the end, gives the runs: ${said(up)}. And for the other: ${said(down)}.`, { now: [h.at([a, b]), h.at([c, d])] }, { now: [[0, up.length - 1], [1, down.length - 1]] }, { k })
          let i = 0
          while (i + 1 < Math.min(up.length, down.length) && up[i] === down[i]) i++
          const same = up[i] === down[i], seen = Array.from({ length: i + 1 }, (_, j) => j)
          yield draw('shared', same ? `All runs of the shorter way are the same in the other one. So ${name(p.part)} is the highest room, on floor ${shared}.` : `The first runs that differ are ${up[i]} and ${down[i]} to the ${i % 2 ? 'left' : 'right'}. They share ${Math.min(up[i], down[i])} of them, so the ways part on floor ${shared}, in ${name(p.part)}.`, { kept: h.up(0, shared) }, { kept: seen.slice(0, same ? i + 1 : i).flatMap((j) => [[0, j], [1, j]]), ...(same ? {} : { pair: [[0, i], [1, i]] }) }, { shared, k })
          yield draw(['climb', back ? 'back' : 'over'], `${a}/${b} is on floor ${climb + shared}, so ${climb} lead up. ${back ? `${k} is not more, so the walk ends on this way, on floor ${climb + shared} - ${k} = ${p.depth}.` : `Of ${k} there are ${left} left to go down the other way, to floor ${shared} + ${left} = ${shared + left}${shared + left > p.depth ? `. It ends on floor ${p.depth}` : ''}.`}`, { pair: h.up(shared, Infinity), now: [h.at(p.part)] }, { pair: all(0, up) }, { shared, climb, k })
          // Build the room from the runs of its way.
          const way = back ? up : down, row = back ? 0 : 1, used = []
          let steps = p.depth, near = [0, 1, 1, 0]
          const parts = []
          way.forEach((run, j) => { const t = Math.min(run, steps); if (!t) return; steps -= t; used.push([row, j]); near = j % 2 ? [near[0], near[1], near[2] + t * near[0], near[3] + t * near[1]] : [near[0] + t * near[2], near[1] + t * near[3], near[2], near[3]]; parts.push(`${t} ${j % 2 ? 'left' : 'right'}`) })
          yield draw([...(used.some(([, j]) => j % 2 === 0) ? ['go-right'] : []), ...(used.some(([, j]) => j % 2) ? ['go-left'] : []), 'room'], `${parts.length ? `Take ${parts.join(', ')}` : 'Take no staircase'}. The neighbours are then ${near[0]}/${near[1]} and ${near[2]}/${near[3]}, and between them is room ${name(p.room)}.`, { good: [h.at(p.room)], pair: [[near[0], near[1]], [near[2], near[3]]].map((x) => h.at(x)).filter((x) => x !== undefined) }, { good: used }, { shared, climb, k })
          out.push(p.room)
        }
        return out
      },
      code: {
        python: `
def rooms(walks):
    ends = []
    for a, b, c, d, k in walks:
        up, down = runs(a, b), runs(c, d)                        #@ runs
        shared = 0
        for x, y in zip(up, down):
            shared += min(x, y)                                  #@ shared
            if x != y:
                break
        climb = sum(up) - shared                                 #@ climb
        if k <= climb:
            ends.append(room(up, shared + climb - k))            #@ back
        else:
            ends.append(room(down, shared + k - climb))          #@ over
    return ends


def runs(p, q):
    # How often the way from the top goes right, left, right ...
    out = []
    while q:
        out.append(p // q)
        p, q = q, p % q
    out[-1] -= 1
    return out


def room(way, steps):
    # lp/lq is the nearest smaller fraction above, rp/rq the nearest larger one.
    lp, lq, rp, rq, right = 0, 1, 1, 0, True
    for run in way:
        run = min(run, steps)
        steps -= run
        if right:
            lp, lq = lp + run * rp, lq + run * rq                #@ go-right
        else:
            rp, rq = rp + run * lp, rq + run * lq                #@ go-left
        right = not right
    return [lp + rp, lq + rq]                                    #@ room
`,
        js: `
function rooms(walks) {
  return walks.map(([a, b, c, d, k]) => {
    const up = runs(a, b), down = runs(c, d);                    //@ runs
    let shared = 0;
    for (let i = 0; i < Math.min(up.length, down.length); i++) {
      shared += Math.min(up[i], down[i]);                        //@ shared
      if (up[i] !== down[i]) break;
    }
    const climb = up.reduce((sum, run) => sum + run, 0) - shared;   //@ climb
    if (k <= climb) return room(up, shared + climb - k);         //@ back
    return room(down, shared + k - climb);                       //@ over
  });
}

// How often the way from the top goes right, left, right ...
function runs(p, q) {
  const out = [];
  while (q) {
    out.push(Math.floor(p / q));
    [p, q] = [q, p % q];
  }
  out[out.length - 1]--;
  return out;
}

// lp/lq is the nearest smaller fraction above, rp/rq the nearest larger one.
function room(way, steps) {
  let lp = 0, lq = 1, rp = 1, rq = 0, right = true;
  for (const all of way) {
    const run = Math.min(all, steps);
    steps -= run;
    if (right) {
      lp += run * rp;                                            //@ go-right
      lq += run * rq;                                            //@ go-right
    } else {
      rp += run * lp;                                            //@ go-left
      rq += run * lq;                                            //@ go-left
    }
    right = !right;
  }
  return [lp + rp, lq + rq];                                     //@ room
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] rooms(int[][] walks) {
    int[][] ends = new int[walks.length][];
    for (int w = 0; w < walks.length; w++) {
      int[] walk = walks[w];
      List<Long> up = runs(walk[0], walk[1]), down = runs(walk[2], walk[3]);   //@ runs
      long k = walk[4], shared = 0, climb = 0;
      for (int i = 0; i < Math.min(up.size(), down.size()); i++) {
        long x = up.get(i), y = down.get(i);
        shared += Math.min(x, y);                                //@ shared
        if (x != y) break;
      }
      for (long run : up) climb += run;                          //@ climb
      climb -= shared;                                           //@ climb
      if (k <= climb) ends[w] = room(up, shared + climb - k);    //@ back
      else ends[w] = room(down, shared + k - climb);             //@ over
    }
    return ends;
  }

  // How often the way from the top goes right, left, right ...
  static List<Long> runs(long p, long q) {
    List<Long> out = new ArrayList<>();
    while (q > 0) {
      out.add(p / q);
      long rest = p % q;
      p = q;
      q = rest;
    }
    out.set(out.size() - 1, out.get(out.size() - 1) - 1);
    return out;
  }

  // lp/lq is the nearest smaller fraction above, rp/rq the nearest larger one.
  static int[] room(List<Long> way, long steps) {
    long lp = 0, lq = 1, rp = 1, rq = 0;
    boolean right = true;
    for (long all : way) {
      long run = Math.min(all, steps);
      steps -= run;
      if (right) {
        lp += run * rp;                                          //@ go-right
        lq += run * rq;                                          //@ go-right
      } else {
        rp += run * lp;                                          //@ go-left
        rq += run * lq;                                          //@ go-left
      }
      right = !right;
    }
    return new int[] {(int) (lp + rp), (int) (lq + rq)};         //@ room
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

// How often the way from the top goes right, left, right ...
vector<long long> runs(long long p, long long q) {
  vector<long long> out;
  while (q) {
    out.push_back(p / q);
    p %= q;
    swap(p, q);
  }
  out.back()--;
  return out;
}

// lp/lq is the nearest smaller fraction above, rp/rq the nearest larger one.
vector<int> room(const vector<long long>& way, long long steps) {
  long long lp = 0, lq = 1, rp = 1, rq = 0;
  bool right = true;
  for (long long all : way) {
    long long run = min(all, steps);
    steps -= run;
    if (right) {
      lp += run * rp;                                            //@ go-right
      lq += run * rq;                                            //@ go-right
    } else {
      rp += run * lp;                                            //@ go-left
      rq += run * lq;                                            //@ go-left
    }
    right = !right;
  }
  return {(int)(lp + rp), (int)(lq + rq)};                       //@ room
}

vector<vector<int>> rooms(vector<vector<int>>& walks) {
  vector<vector<int>> ends;
  for (auto& walk : walks) {
    auto up = runs(walk[0], walk[1]), down = runs(walk[2], walk[3]);   //@ runs
    long long k = walk[4], shared = 0;
    for (size_t i = 0; i < min(up.size(), down.size()); i++) {
      shared += min(up[i], down[i]);                             //@ shared
      if (up[i] != down[i]) break;
    }
    long long climb = accumulate(up.begin(), up.end(), 0LL) - shared;   //@ climb
    if (k <= climb) ends.push_back(room(up, shared + climb - k));   //@ back
    else ends.push_back(room(down, shared + k - climb));         //@ over
  }
  return ends;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Forgets that the last run is 1 too long', js: flaw(['out[out.length - 1] -= 1; ', ''], ['total(up) - shared', 'total(up) - 1 - shared']) },
    { name: 'Counts only runs of the same length', js: flaw(['shared += Math.min(up[i], down[i]);\n      if (up[i] !== down[i]) break;', 'if (up[i] !== down[i]) break;\n      shared += up[i];']) },
    { name: 'Goes on comparing after the ways have parted', js: flaw(['      if (up[i] !== down[i]) break;\n', '']) },
    { name: 'Goes always over the top', js: flaw(['const climb', 'shared = 0;\n    const climb']) },
    { name: 'Counts from the top on the way up', js: flaw(['room(up, shared + climb - k)', 'room(up, k)']) },
    { name: 'Adds k to a floor in 32 bits', js: flaw(['shared + climb - k', '(shared + climb - k) | 0'], ['shared + k - climb', '(shared + k - climb) | 0']), why: 'The sum only gets too large when the ways part hundreds of millions of floors down. That takes numbers far too large for the small tests.' },
    { name: 'Walks on after the end', js: flaw(['const t = Math.min(run, steps);', 'const t = i === way.length - 1 ? steps : Math.min(run, steps);']) },
  ],
  mistakes: [
    { title: 'Taking the quotients of Euclid as they are', text: 'Euclid goes on until one number is 0. But the room is reached one step earlier, when both are 1. So the last quotient is 1 too long as a run. Left as it is, the way to 1/2 goes on to 1/3, and it is no use to correct only the length of the way.', wrong: 'Forgets that the last run is 1 too long', shows: { walks: [[1, 2, 3, 5, 9]] } },
    { title: 'Leaving out the run in which the ways part', text: 'If one way goes left 3 times and the other one 8 times, they still go down 3 staircases together. So the shorter of the two different runs belongs to the shared part. Everything after that does not.', wrong: 'Counts only runs of the same length', shows: { walks: [[2, 9, 1, 9, 2]] } },
    { title: 'Adding k to a floor in 32 bits', text: 'The ways part up to a billion floors down, and k can be two billion. Their sum no longer fits into an `int` of Java or C++. It turns negative, and the walk ends in a wrong room.' },
    { title: 'Comparing fractions by multiplying', text: 'Whether a/b is smaller than c/d can be seen from a · d and c · b. With numbers up to a billion these products reach 10^18. That is fine in a 64-bit number, but too much for a number in JavaScript. Subtracting or dividing keeps everything small.' },
  ],
  questions: [
    { q: 'Why does every fraction occur once, and in lowest terms?', a: 'For two neighbours p/q and r/s the difference r · q - p · s is always 1. It is so for 0/1 and 1/0, and adding tops and bottoms keeps it. So no common divisor can hide in a room. And since each way down goes to the side on which the fraction lies, you come to it in only one way.' },
    { q: 'What is special about the room where the two ways part?', a: 'It is the simplest fraction from the start to the goal: of all those between the two, including both, it has the smallest top and the smallest bottom. Everything else in between lies below it in the house.' },
    { q: 'How many runs can a way have?', a: 'The most come from two neighbours in the row 1, 1, 2, 3, 5, 8, in which each number is the sum of the two before. Then nearly every run is 1. Below a billion that makes 42 of them, so a way is described by a few dozen numbers at most.' },
    { q: 'Could the two rooms also be found without lists of runs?', a: 'For the parting room, yes: take off the common whole part, turn both fractions over, and go on. But to cut a way at a given floor you need the runs, or you have to go through the divisions a second time.' },
  ],
  related: ['common-ancestor-in-a-search-tree', 'greatest-common-divisor', 'common-divisor-as-a-sum'],
}
