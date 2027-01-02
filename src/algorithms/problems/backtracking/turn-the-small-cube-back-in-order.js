// The 24 cells of the cube: four for each side, and the sides in the order left, right, down, up, back, front.
// A cell is a point: 2 or -2 along the axis of its side, 1 or -1 along the two others.
const SIDES = 'LRDUBF'
const pointOf = (i) => {
  const a = i >> 3, p = [0, 0, 0]
  p[a] = i & 4 ? 2 : -2
  p[(a + 1) % 3] = i & 2 ? 1 : -1
  p[(a + 2) % 3] = i & 1 ? 1 : -1
  return p
}
const indexOf = (p) => {
  const a = p.findIndex((x) => Math.abs(x) === 2)
  return 8 * a + (p[a] > 0 ? 4 : 0) + (p[(a + 1) % 3] > 0 ? 2 : 0) + (p[(a + 2) % 3] > 0 ? 1 : 0)
}
const TURNS = {}
for (let side = 0; side < 6; side++) {
  const axis = side >> 1, sign = side % 2 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3, source = Array.from({ length: 24 }, (_, i) => i)
  for (let i = 0; i < 24; i++) {
    const p = pointOf(i), q = [...p]
    if (p[axis] * sign < 0) continue
    q[b] = sign * p[c]
    q[c] = -sign * p[b]
    source[indexOf(q)] = i
  }
  let table = source
  for (const times of '123') {
    TURNS[SIDES[side] + times] = table
    table = source.map((i) => table[i])
  }
}
const turned = (cube, name) => TURNS[name].map((i) => cube[i]).join('')
const START = [...SIDES].map((x) => x.repeat(4)).join('')
const NINE = ['R', 'U', 'F'].flatMap((side) => ['1', '2', '3'].map((times) => side + times))
const undo = (name) => name[0] + (4 - name[1])
const mixed = (mix) => mix.reduce(turned, START)
const inOrder = (cube) => [0, 4, 8, 12, 16, 20].every((i) => cube.slice(i, i + 4) === cube[i].repeat(4))
// The corner at the back, down on the left never moves with right, up and front. Its three colours say how the cube in order looks.
const goalOf = (cube) => [...SIDES].map((_, s) => SIDES[SIDES.indexOf(cube[8 * (s >> 1)]) ^ (s % 2)].repeat(4)).join('')
function solve(mix) {
  const cube = mixed(mix), done = goalOf(cube)
  const ways = [new Map([[cube, []]]), new Map([[done, []]])], layers = [[cube], [done]], rounds = []
  while (cube !== done) {
    const k = layers[0].length <= layers[1].length ? 0 : 1, fresh = []
    let meet = null
    for (const now of layers[k]) {
      for (const name of NINE) {
        const after = turned(now, name)
        if (meet || ways[k].has(after)) continue
        ways[k].set(after, k ? [undo(name), ...ways[1].get(now)] : [...ways[0].get(now), name])
        fresh.push(after)
        if (ways[1 - k].has(after)) meet = after
      }
    }
    layers[k] = fresh
    rounds.push({ k, count: fresh.length, cube: meet ?? fresh[0], meet })
    if (meet) return { cube, done, rounds, answer: [...ways[0].get(meet), ...ways[1].get(meet)], first: ways[0].get(meet).length }
  }
  return { cube, done, rounds, answer: [], first: 0 }
}
// A long row of turns, always the same for the same number
function longMix(seed) {
  let x = seed * 7919
  const next = (n) => { x = (x * 48271) % 2147483647; return x % n }
  return Array.from({ length: 1000 }, () => 'UDLRFB'[next(6)] + (1 + next(3)))
}
const CUBE = { type: 'grid', look: 'table', label: 'four cells on each side of the cube' }
const draw = (cube, tone = {}) => ({ rows: [0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5].map((s) => cube[4 * s + r])), top: [...SIDES], tone })
const cellsOf = (test) => Array.from({ length: 24 }, (_, i) => i).filter(test).map((i) => [i % 4, i >> 2])
const ALL = cellsOf(() => true)
const FIXED = cellsOf((i) => i % 8 === 0)
const many = (n, what) => `${n.toLocaleString('en')} ${what}${n === 1 ? '' : 's'}`
// A solution for the wrong answers below, with one thing changed in each
const SOLVER = `
function turnBack(mix) {
  const sides = 'LRDUBF', turns = {}, names = [];
  const point = (i) => {
    const a = i >> 3, p = [0, 0, 0];
    p[a] = i & 4 ? 2 : -2;
    p[(a + 1) % 3] = i & 2 ? 1 : -1;
    p[(a + 2) % 3] = i & 1 ? 1 : -1;
    return p;
  };
  const index = (p) => {
    const a = p.findIndex((x) => Math.abs(x) === 2);
    return 8 * a + (p[a] > 0 ? 4 : 0) + (p[(a + 1) % 3] > 0 ? 2 : 0) + (p[(a + 2) % 3] > 0 ? 1 : 0);
  };
  for (let s = 0; s < 6; s++) {
    const axis = s >> 1, sign = s % 2 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3;
    const source = Array.from({ length: 24 }, (_, i) => i);
    for (let i = 0; i < 24; i++) {
      const p = point(i), q = [...p];
      if (p[axis] * sign < 0) continue;
      q[b] = sign * p[c];
      q[c] = -sign * p[b];
      source[index(q)] = i;
    }
    let table = source;
    for (const times of '123') {
      turns[sides[s] + times] = table;
      table = source.map((i) => table[i]);
    }
    if (s % 2) names.push(sides[s] + '1', sides[s] + '2', sides[s] + '3');
  }
  const turn = (cube, name) => turns[name].map((i) => cube[i]).join('');
  const start = [...sides].map((side) => side.repeat(4)).join('');
  const cube = mix.reduce((now, name) => turn(now, name), start);
  const done = [...sides].map((_, s) => sides[sides.indexOf(cube[8 * (s >> 1)]) ^ (s % 2)].repeat(4)).join('');
  const undo = (name) => name[0] + (4 - name[1]);
  if (cube === done) return [];
  const ways = [new Map([[cube, []]]), new Map([[done, []]])], layers = [[cube], [done]];
  while (true) {
    const k = layers[0].length <= layers[1].length ? 0 : 1, fresh = [];
    for (const now of layers[k]) {
      for (const name of names) {
        const after = turn(now, name);
        if (ways[k].has(after)) continue;
        ways[k].set(after, k === 0 ? [...ways[0].get(now), name] : [undo(name), ...ways[1].get(now)]);
        if (ways[1 - k].has(after)) return [...ways[0].get(after), ...ways[1].get(after)];
        fresh.push(after);
      }
    }
    layers[k] = fresh;
  }
}
`

export default {
  rank: 18017,
  title: 'Turn the small cube back in order',
  known: ['pocket cube'],
  also: ['2x2x2 cube solver', 'bidirectional breadth-first search', 'shortest solution of a small cube'],
  level: 'very hard',
  sections: ['graph-search', 'offline-methods'],
  parts: { backtracking: 'recursion', 'graph-search': 'states-as-points', 'offline-methods': 'cycles-and-meet-in-the-middle' },
  tags: ['breadth-first search', 'meet in the middle', 'hash map', 'simulation'],
  topics: [],
  about: 'A cube of two by two by two has been mixed up by a row of turns. Find a shortest row of turns that gives every side a single colour again.',

  task: [
    'A small cube consists of eight corner pieces, two along each edge. Its sides are U (up), D (down), L (left), R (right), F (front) and B (back). A turn is written as the letter of a side and a number: how many quarter turns this side makes, 1, 2 or 3, clockwise for somebody who looks at it from outside. Each of them is one turn, `R2` as well.',
    'At first every side had a colour of its own. Then the turns in `mix` were made, one after the other.',
    'Return a shortest row of turns that brings the cube in order: every side shows a single colour. It does not matter which colour lies on which side then. If several shortest rows are right, any of them is accepted. If the cube is in order already, return an empty list.',
  ],
  call: {
    name: 'turnBack',
    takes: { mix: { type: 'string[]', label: 'Turns that mixed the cube', least: 1, upTo: 1000, most: 8 } },
    gives: 'string[]',
    valid({ mix }) {
      if (mix.some((name) => !/^[UDLRFB][123]$/.test(name))) return 'A turn is one of the letters U, D, L, R, F, B and a number from 1 to 3.'
    },
  },
  same: (got, want, { mix }) => Array.isArray(got) && got.length === want.length && got.every((name) => /^[UDLRFB][123]$/.test(name)) && inOrder(got.reduce(turned, mixed(mix))),
  examples: [
    { in: { mix: ['U1', 'D1', 'F1', 'R3', 'B1'] }, out: ['F3', 'U1', 'F3', 'R2'], why: 'Going back turn by turn would take five. Four are enough, and then other colours are up and in front than at the beginning.' },
    { in: { mix: ['R1', 'L3'] }, out: [], why: 'Both halves have turned the same way round. So the whole cube was turned, and each side still has one colour.' },
    { in: { mix: ['F3', 'F3'] }, out: ['F2'], why: 'Six quarter turns of the front are the same as two. One more half turn puts it right.' },
  ],
  limits: [
    { is: 'Up to 1,000 turns in `mix`', so: 'The row can be long, but the cube has only 3,674,160 positions, if you do not count how it lies in the hand.' },
    { is: 'A turn is one of 18: six sides, each with the numbers 1 to 3', met: ({ mix }) => new Set(mix.map((name) => name[0])).size > 1, so: 'No position is more than 11 turns away from the order. A single walk over that distance meets millions of positions.' },
  ],
  hints: [
    'Write the cube as 24 letters, four for each side. Then a turn is nothing but a fixed new order of these letters.',
    'If you turn the left side, the right side has turned against it just as well. Which sides do you really need, and what does that say about one of the corners?',
    'Within 5 turns you meet about 12,000 cubes, within 11 more than 3 million. What if you also start at the other end?',
  ],
  asks: {
    views: { cube: CUBE },
    *steps({ mix }) {
      const { cube, answer } = solve(mix)
      yield { say: 'The cube in order: six sides with four cells each, and every side has its own colour. The letter stands for the colour.', cube: draw(START, { good: ALL }) }
      yield { say: `Make the turns ${mix.join(', ')}. Now the colours are mixed.`, cube: draw(cube) }
      let now = cube
      for (const [i, name] of answer.entries()) {
        const before = now
        now = turned(now, name)
        yield { say: i === answer.length - 1 ? `${name}: each side has a single colour again. Return the ${answer.length} turns.` : `Turn ${name} moves ${cellsOf((k) => TURNS[name][k] !== k).length} cells to other places.`, cube: draw(now, i === answer.length - 1 ? { good: ALL } : { now: cellsOf((k) => now[k] !== before[k]) }) }
      }
    },
  },
  hidden: [
    { name: 'The whole cube was turned', in: { mix: ['U3', 'D1'] }, breaks: 'Waiting until the first colours are on their old sides. Each side has one colour, so nothing is left to do.', catches: ['Wants each colour back on its old side', 'Goes back turn by turn'] },
    { name: 'Turned upside down', in: { mix: ['F2', 'B2'] }, breaks: 'The same with half turns. Up and down have changed places, and the cube is in order.', catches: ['Wants each colour back on its old side'] },
    { name: 'A single turn', in: { mix: ['B1'] }, breaks: 'Expecting at least one step on both walks. One of them never leaves its first cube here.' },
    { name: 'Three half turns', in: { mix: ['U2', 'R2', 'F2'] }, breaks: 'Going round by quarter turns only. A half turn is one turn, so the answer has three.', catches: ['Counts a half turn as two'] },
    { name: 'Up, then left', in: { mix: ['U1', 'L1'] }, breaks: 'Mixing with R instead of L. That gives the same cube, but it lies differently, and the answer turns the wrong sides.', catches: ['Turns R instead of L when mixing', 'Does not take back the second walk'] },
    { name: 'There and back again', in: { mix: ['R1', 'U1', 'R3', 'U3'] }, breaks: 'Thinking that opposite turns cancel. Between them another side has moved, and it takes four turns.', catches: ['Does not take back the second walk'] },
    { name: 'All six sides', in: { mix: ['D1', 'L2', 'F1', 'R3', 'U2', 'B3'] }, breaks: 'Mixing up where the cells of one side go. Each of the six sides moves here once.', catches: ['Turns R instead of L when mixing'] },
    { name: 'Eleven turns away', make: () => ({ mix: ['F3', 'L3', 'R2', 'F1', 'L1', 'B2', 'F1', 'B3', 'R3', 'B3', 'U1', 'R3', 'D3', 'R1'] }), want: ({ mix }) => solve(mix).answer, breaks: 'Walking from one end only. Nearly all 3,674,160 cubes come before the one in order, each with its way.', catches: ['one-walk'] },
    { name: 'Eleven turns once more', make: () => ({ mix: ['F2', 'R1', 'L2', 'R2', 'U3', 'B3', 'R2', 'D2', 'F2', 'D1', 'L3', 'U2', 'L1', 'D1'] }), want: ({ mix }) => solve(mix).answer, breaks: 'Searching in depth, turn by turn. Eleven turns with nine choices each are more than 31 billion rows.', catches: ['one-walk'] },
    { name: 'A thousand turns', make: () => ({ mix: longMix(5) }), want: ({ mix }) => solve(mix).answer, breaks: 'Undoing them all. After a thousand turns the cube is still only ten turns away from the order.', catches: ['one-walk', 'Goes back turn by turn'] },
  ],
  random: (r) => ({ mix: r.list(r.int(1, 5), () => r.pick([...'UDLRFB']) + r.int(1, 3)) }),

  approaches: [
    {
      id: 'one-walk',
      name: 'One walk from the mixed cube',
      time: 'O(9ᵐ)', space: 'O(9ᵐ)',
      growth: false,
      cost: 'For an answer of m turns. With nine turns at each cube the walk grows about sixfold per turn: 12,224 cubes within 5 turns, 1,160,000 within 8, and all 3,674,160 at the end. For each of them the way is kept as well.',
      idea: [
        'Write the cube as 24 letters. For each turn, work out once from which place every cell gets its letter. Then a turn is a walk through a list of 24 numbers.',
        'Turning the left side is the same as turning the right one and then the whole cube. How the cube lies does not matter, so turns of R, U and F are enough. The corner at the back, down on the left never moves then, and its three colours tell how the cube in order has to look.',
        'From the mixed cube make all nine turns, from the new cubes again, and so on. Remember for each new cube the way that led to it. The first time the cube in order turns up, its way is the answer.',
      ],
      right: 'After k rounds exactly the cubes are known that can be reached with at most k turns of R, U and F. Every row with the other three sides can be rewritten into one of the same length with these, only the cube lies differently at the end. So the round in which the cube in order appears first gives the fewest turns.',
      use: 'When the answer is short or the number of positions is small. It also gives the distance of all positions at once.',
      views: { cube: CUBE, count: { type: 'map', label: 'new cubes after each turn' } },
      *steps({ mix }) {
        const { cube, done, answer } = solve(mix), pairs = [['0', '1']]
        yield { at: ['mix'], say: `Make the ${many(mix.length, 'turn')} on the cube in order. This is the mixed cube.`, vars: {}, cube: draw(cube), count: { pairs: [] } }
        yield { at: ['goal', 'begin'], say: 'The marked corner never moves. Its three colours say how the cube in order looks.', vars: {}, cube: draw(cube, { kept: FIXED }), count: { pairs: [...pairs] } }
        const known = new Set([cube])
        let layer = [cube], now = cube, k = 0
        while (k < answer.length && known.size < 3000) {
          const fresh = []
          for (const one of layer) for (const name of NINE) { const after = turned(one, name); if (!known.has(after)) { known.add(after); fresh.push(after) } }
          layer = fresh
          const before = now
          now = turned(now, answer[k++])
          const last = k === answer.length
          pairs.push([`${k}`, fresh.length.toLocaleString('en')])
          yield { at: ['look', 'turn', 'keep'], say: `${many(fresh.length, 'new cube')} with ${many(k, 'turn')}. ${last ? 'The cube in order is among them.' : 'One of them is shown here.'}`, vars: {}, cube: draw(now, last ? { good: ALL } : { now: cellsOf((i) => now[i] !== before[i]) }), count: { pairs: [...pairs], tone: { now: [`${k}`] } } }
        }
        if (k < answer.length) yield { at: ['look', 'turn', 'keep'], say: `It goes on like this, with about six times as many cubes in each round, up to ${answer.length} turns.`, vars: {}, cube: draw(done), count: { pairs: [...pairs] } }
        yield { at: ['end'], say: answer.length ? `Its way is ${answer.join(', ')}. Return it.` : 'The mixed cube is in order already. Return an empty list.', vars: {}, cube: draw(done, { good: ALL }), count: { pairs: [...pairs] } }
        return answer
      },
      code: {
        python: `
SIDES = "LRDUBF"                                          # opposite sides stand together
NINE = ["R1", "R2", "R3", "U1", "U2", "U3", "F1", "F2", "F3"]


def make_turns():
    def point(i):                                         # cell i, four for each side
        a, p = i // 8, [0, 0, 0]
        p[a] = 2 if i & 4 else -2
        p[(a + 1) % 3] = 1 if i & 2 else -1
        p[(a + 2) % 3] = 1 if i & 1 else -1
        return p

    def index(p):
        a = [abs(x) for x in p].index(2)
        return 8 * a + 4 * (p[a] > 0) + 2 * (p[(a + 1) % 3] > 0) + (p[(a + 2) % 3] > 0)

    turns = {}
    for s, side in enumerate(SIDES):
        axis, sign = s // 2, 1 if s % 2 else -1
        b, c = (axis + 1) % 3, (axis + 2) % 3
        source = list(range(24))
        for i in range(24):
            p = point(i)
            if p[axis] * sign > 0:                        # this cell moves with the side
                p[b], p[c] = sign * p[c], -sign * p[b]
                source[index(p)] = i
        table = source
        for times in "123":
            turns[side + times] = table
            table = [table[i] for i in source]
    return turns


def turn(cube, table):
    return "".join([cube[i] for i in table])


def turn_back(mix):
    turns = make_turns()
    cube = "".join(side * 4 for side in SIDES)
    for name in mix:                                      #@ mix
        cube = turn(cube, turns[name])                    #@ mix

    done = ""
    for s in range(6):                                    # the corner at 0, 8 and 16 stays
        colour = SIDES.index(cube[s // 2 * 8])            #@ goal
        done += SIDES[colour ^ s % 2] * 4                 #@ goal

    ways, layer = {cube: []}, [cube]                      #@ begin
    while done not in ways:                               #@ look
        fresh = []
        for now in layer:
            for name in NINE:
                after = turn(now, turns[name])            #@ turn
                if after not in ways:                     #@ keep
                    ways[after] = ways[now] + [name]      #@ keep
                    fresh.append(after)                   #@ keep
        layer = fresh
    return ways[done]                                     #@ end
`,
        js: `
const SIDES = 'LRDUBF';                                   // opposite sides stand together
const NINE = ['R1', 'R2', 'R3', 'U1', 'U2', 'U3', 'F1', 'F2', 'F3'];

function makeTurns() {
  const point = (i) => {                                  // cell i, four for each side
    const a = i >> 3, p = [0, 0, 0];
    p[a] = i & 4 ? 2 : -2;
    p[(a + 1) % 3] = i & 2 ? 1 : -1;
    p[(a + 2) % 3] = i & 1 ? 1 : -1;
    return p;
  };
  const index = (p) => {
    const a = p.findIndex((x) => Math.abs(x) === 2);
    return 8 * a + 4 * (p[a] > 0) + 2 * (p[(a + 1) % 3] > 0) + (p[(a + 2) % 3] > 0);
  };
  const turns = {};
  for (let s = 0; s < 6; s++) {
    const axis = s >> 1, sign = s % 2 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3;
    const source = Array.from({ length: 24 }, (_, i) => i);
    for (let i = 0; i < 24; i++) {
      const p = point(i);
      if (p[axis] * sign < 0) continue;                   // this cell does not move
      [p[b], p[c]] = [sign * p[c], -sign * p[b]];
      source[index(p)] = i;
    }
    let table = source;
    for (const times of '123') {
      turns[SIDES[s] + times] = table;
      const last = table;
      table = source.map((i) => last[i]);
    }
  }
  return turns;
}

function turnBack(mix) {
  const turns = makeTurns();
  const turn = (cube, name) => {
    let after = '';
    for (const i of turns[name]) after += cube[i];
    return after;
  };
  let cube = [...SIDES].map((side) => side.repeat(4)).join(''), done = '';
  for (const name of mix) cube = turn(cube, name);        //@ mix
  for (let s = 0; s < 6; s++) {                           // the corner at 0, 8 and 16 stays
    const colour = SIDES.indexOf(cube[(s >> 1) * 8]);     //@ goal
    done += SIDES[colour ^ (s % 2)].repeat(4);            //@ goal
  }

  const ways = new Map([[cube, []]]);                     //@ begin
  let layer = [cube];                                     //@ begin
  while (!ways.has(done)) {                               //@ look
    const fresh = [];
    for (const now of layer) {
      for (const name of NINE) {
        const after = turn(now, name);                    //@ turn
        if (ways.has(after)) continue;                    //@ keep
        ways.set(after, [...ways.get(now), name]);        //@ keep
        fresh.push(after);                                //@ keep
      }
    }
    layer = fresh;
  }
  return ways.get(done);                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final String SIDES = "LRDUBF";                   // opposite sides stand together
  static final String[] NINE = {"R1", "R2", "R3", "U1", "U2", "U3", "F1", "F2", "F3"};
  static Map<String, int[]> turns;

  static int[] point(int i) {                             // cell i, four for each side
    int a = i / 8;
    int[] p = new int[3];
    p[a] = (i & 4) > 0 ? 2 : -2;
    p[(a + 1) % 3] = (i & 2) > 0 ? 1 : -1;
    p[(a + 2) % 3] = (i & 1) > 0 ? 1 : -1;
    return p;
  }

  static void makeTurns() {
    turns = new HashMap<>();
    for (int s = 0; s < 6; s++) {
      int axis = s / 2, sign = s % 2 == 1 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3;
      int[] source = new int[24], table = new int[24];
      for (int i = 0; i < 24; i++) {
        int[] p = point(i);
        if (p[axis] * sign > 0) {                         // this cell moves with the side
          int old = p[b];
          p[b] = sign * p[c];
          p[c] = -sign * old;
        }
        for (int k = 0; k < 24; k++) if (Arrays.equals(point(k), p)) source[k] = i;
        table[i] = i;
      }
      for (int times = 1; times <= 3; times++) {
        int[] next = new int[24];
        for (int i = 0; i < 24; i++) next[i] = table[source[i]];
        table = next;
        turns.put(SIDES.charAt(s) + "" + times, table);
      }
    }
  }

  static String turn(String cube, String name) {
    char[] after = new char[24];
    int[] table = turns.get(name);
    for (int i = 0; i < 24; i++) after[i] = cube.charAt(table[i]);
    return new String(after);
  }

  static String[] turnBack(String[] mix) {
    makeTurns();
    String cube = "LLLLRRRRDDDDUUUUBBBBFFFF", done = "";
    for (String name : mix) cube = turn(cube, name);      //@ mix
    for (int s = 0; s < 6; s++) {                         // the corner at 0, 8 and 16 stays
      int colour = SIDES.indexOf(cube.charAt(s / 2 * 8)); //@ goal
      done += SIDES.substring(colour ^ s % 2, (colour ^ s % 2) + 1).repeat(4);   //@ goal
    }

    Map<String, String> ways = new HashMap<>(Map.of(cube, ""));   //@ begin
    List<String> layer = List.of(cube);                   //@ begin
    while (!ways.containsKey(done)) {                     //@ look
      List<String> fresh = new ArrayList<>();
      for (String now : layer) {
        for (String name : NINE) {
          String after = turn(now, name);                 //@ turn
          if (ways.containsKey(after)) continue;          //@ keep
          ways.put(after, ways.get(now) + " " + name);    //@ keep
          fresh.add(after);                               //@ keep
        }
      }
      layer = fresh;
    }
    String way = ways.get(done).trim();                   //@ end
    return way.isEmpty() ? new String[0] : way.split(" ");   //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

const string SIDES = "LRDUBF";                            // opposite sides stand together
const vector<string> NINE = {"R1", "R2", "R3", "U1", "U2", "U3", "F1", "F2", "F3"};
unordered_map<string, array<int, 24>> turns;

array<int, 3> point(int i) {                              // cell i, four for each side
  int a = i / 8;
  array<int, 3> p;
  p[a] = i & 4 ? 2 : -2;
  p[(a + 1) % 3] = i & 2 ? 1 : -1;
  p[(a + 2) % 3] = i & 1 ? 1 : -1;
  return p;
}

void makeTurns() {
  for (int s = 0; s < 6; s++) {
    int axis = s / 2, sign = s % 2 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3;
    array<int, 24> source, table;
    for (int i = 0; i < 24; i++) {
      array<int, 3> p = point(i), q = p;
      if (p[axis] * sign > 0) {                           // this cell moves with the side
        q[b] = sign * p[c];
        q[c] = -sign * p[b];
      }
      for (int k = 0; k < 24; k++) if (point(k) == q) source[k] = i;
      table[i] = i;
    }
    for (char times : {'1', '2', '3'}) {
      array<int, 24> old = table;
      for (int i = 0; i < 24; i++) table[i] = old[source[i]];
      turns[string{SIDES[s], times}] = table;
    }
  }
}

string turn(const string& cube, const string& name) {
  string after = cube;
  const array<int, 24>& table = turns[name];
  for (int i = 0; i < 24; i++) after[i] = cube[table[i]];
  return after;
}

vector<string> turnBack(const vector<string>& mix) {
  makeTurns();
  string cube = "LLLLRRRRDDDDUUUUBBBBFFFF", done;
  for (const string& name : mix) cube = turn(cube, name); //@ mix
  for (int s = 0; s < 6; s++) {                           // the corner at 0, 8 and 16 stays
    int colour = SIDES.find(cube[s / 2 * 8]);             //@ goal
    done += string(4, SIDES[colour ^ (s % 2)]);           //@ goal
  }

  unordered_map<string, vector<string>> ways = {{cube, {}}};   //@ begin
  vector<string> layer = {cube};                          //@ begin
  while (!ways.count(done)) {                             //@ look
    vector<string> fresh;
    for (const string& now : layer) {
      for (const string& name : NINE) {
        string after = turn(now, name);                   //@ turn
        if (ways.count(after)) continue;                  //@ keep
        vector<string> way = ways[now];                   //@ keep
        way.push_back(name);                              //@ keep
        ways[after] = way;                                //@ keep
        fresh.push_back(after);                           //@ keep
      }
    }
    layer = fresh;
  }
  return ways[done];                                      //@ end
}
`,
      },
    },
    {
      id: 'two-walks',
      name: 'Two walks that meet',
      time: 'O(9^(m/2))', space: 'O(9^(m/2))',
      growth: false,
      cost: 'For an answer of m turns each walk makes about half of them. For 11 turns that is 5 from one end and 6 from the other, together fewer than 75,000 cubes instead of 3,674,160.',
      idea: [
        'The cube is written and turned as before, and again only R, U and F are needed. But now there are two walks: one from the mixed cube, and one from the cube in order that the fixed corner asks for.',
        'In each round go one turn further on the side that has fewer new cubes. Keep for the first walk the way from the mixed cube. For the second walk keep the way back to the order: the opposite turn is written in front, so 1 becomes 3, and 2 stays 2.',
        'As soon as a new cube is known to the other walk, put both ways together. The first takes you to this cube, the second brings it in order.',
      ],
      right: 'After some rounds one walk knows all cubes within a turns, the other all within b. If the answer had a + b turns or fewer, the cube after a turns of it would be known to both, and the walks would have met. So the first meeting, one round later, has a + b + 1 turns, and nothing shorter exists. The way of the second walk is right because each turn is taken back by its opposite, the last one first.',
      use: 'Whenever both ends are known and the steps can be undone. Two small circles hold far less than one large one.',
      views: { cube: CUBE, first: { type: 'map', label: 'new cubes, walk from the mixed cube' }, second: { type: 'map', label: 'new cubes, walk from the order' } },
      *steps({ mix }) {
        const { cube, done, answer, rounds, first } = solve(mix), pairs = [[['0', '1']], [['0', '1']]]
        const maps = (k, mark) => ({ first: { pairs: [...pairs[0]], tone: k === 0 ? { now: [mark] } : {} }, second: { pairs: [...pairs[1]], tone: k === 1 ? { now: [mark] } : {} } })
        yield { at: ['mix'], say: `Make the ${many(mix.length, 'turn')} on the cube in order. This is the mixed cube.`, vars: {}, cube: draw(cube), first: { pairs: [] }, second: { pairs: [] } }
        yield { at: answer.length ? ['goal', 'begin'] : ['goal'], say: `The marked corner never moves. Its three colours say how the cube in order looks. ${answer.length ? 'Start one walk here and one there.' : 'It looks just like this one.'}`, vars: {}, cube: draw(cube, { kept: FIXED }), ...maps() }
        for (const { k, count, cube: one, meet } of rounds) {
          const turns = pairs[k].length
          pairs[k].push([`${turns}`, count.toLocaleString('en')])
          const where = k ? 'From the order' : 'From the mixed cube'
          if (meet) yield { at: ['side', 'turn', 'keep', 'meet'], say: `${where}, turn ${turns}: this cube is known to the other walk. They have met.`, vars: {}, cube: draw(one, { pair: ALL }), ...maps(k, `${turns}`) }
          else yield { at: ['side', 'turn', 'keep'], say: `${where}, turn ${turns}: ${many(count, 'new cube')}, one of them is shown. None is known to the other walk.`, vars: {}, cube: draw(one), ...maps(k, `${turns}`) }
        }
        if (answer.length) {
          yield { at: ['meet'], say: `From the mixed cube to here: ${answer.slice(0, first).join(', ') || 'no turn'}. From here to the order: ${answer.slice(first).join(', ') || 'no turn'}.`, vars: {}, cube: draw(answer.slice(0, first).reduce(turned, cube), { pair: ALL }), ...maps() }
          yield { at: ['meet'], say: `Together ${many(answer.length, 'turn')}: ${answer.join(', ')}. Return them.`, vars: {}, cube: draw(done, { good: ALL }), ...maps() }
        } else yield { at: ['none'], say: 'The mixed cube is in order already. Return an empty list.', vars: {}, cube: draw(cube, { good: ALL }), ...maps() }
        return answer
      },
      code: {
        python: `
SIDES = "LRDUBF"                                          # opposite sides stand together
NINE = ["R1", "R2", "R3", "U1", "U2", "U3", "F1", "F2", "F3"]


def make_turns():
    def point(i):                                         # cell i, four for each side
        a, p = i // 8, [0, 0, 0]
        p[a] = 2 if i & 4 else -2
        p[(a + 1) % 3] = 1 if i & 2 else -1
        p[(a + 2) % 3] = 1 if i & 1 else -1
        return p

    def index(p):
        a = [abs(x) for x in p].index(2)
        return 8 * a + 4 * (p[a] > 0) + 2 * (p[(a + 1) % 3] > 0) + (p[(a + 2) % 3] > 0)

    turns = {}
    for s, side in enumerate(SIDES):
        axis, sign = s // 2, 1 if s % 2 else -1
        b, c = (axis + 1) % 3, (axis + 2) % 3
        source = list(range(24))
        for i in range(24):
            p = point(i)
            if p[axis] * sign > 0:                        # this cell moves with the side
                p[b], p[c] = sign * p[c], -sign * p[b]
                source[index(p)] = i
        table = source
        for times in "123":
            turns[side + times] = table
            table = [table[i] for i in source]
    return turns


def turn(cube, table):
    return "".join([cube[i] for i in table])


def turn_back(mix):
    turns = make_turns()
    cube = "".join(side * 4 for side in SIDES)
    for name in mix:                                      #@ mix
        cube = turn(cube, turns[name])                    #@ mix

    done = ""
    for s in range(6):                                    # the corner at 0, 8 and 16 stays
        colour = SIDES.index(cube[s // 2 * 8])            #@ goal
        done += SIDES[colour ^ s % 2] * 4                 #@ goal

    if cube == done:
        return []                                         #@ none
    ways, layers = [{cube: []}, {done: []}], [[cube], [done]]   #@ begin
    while True:
        k = 0 if len(layers[0]) <= len(layers[1]) else 1  #@ side
        fresh = []
        for now in layers[k]:
            for name in NINE:
                after = turn(now, turns[name])            #@ turn
                if after in ways[k]:
                    continue
                back = name[0] + str(4 - int(name[1]))    #@ keep
                way = ways[k][now]                        #@ keep
                ways[k][after] = [back] + way if k else way + [name]   #@ keep
                fresh.append(after)                       #@ keep
                if after in ways[1 - k]:
                    return ways[0][after] + ways[1][after]   #@ meet
        layers[k] = fresh
`,
        js: `
const SIDES = 'LRDUBF';                                   // opposite sides stand together
const NINE = ['R1', 'R2', 'R3', 'U1', 'U2', 'U3', 'F1', 'F2', 'F3'];

function makeTurns() {
  const point = (i) => {                                  // cell i, four for each side
    const a = i >> 3, p = [0, 0, 0];
    p[a] = i & 4 ? 2 : -2;
    p[(a + 1) % 3] = i & 2 ? 1 : -1;
    p[(a + 2) % 3] = i & 1 ? 1 : -1;
    return p;
  };
  const index = (p) => {
    const a = p.findIndex((x) => Math.abs(x) === 2);
    return 8 * a + 4 * (p[a] > 0) + 2 * (p[(a + 1) % 3] > 0) + (p[(a + 2) % 3] > 0);
  };
  const turns = {};
  for (let s = 0; s < 6; s++) {
    const axis = s >> 1, sign = s % 2 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3;
    const source = Array.from({ length: 24 }, (_, i) => i);
    for (let i = 0; i < 24; i++) {
      const p = point(i);
      if (p[axis] * sign < 0) continue;                   // this cell does not move
      [p[b], p[c]] = [sign * p[c], -sign * p[b]];
      source[index(p)] = i;
    }
    let table = source;
    for (const times of '123') {
      turns[SIDES[s] + times] = table;
      const last = table;
      table = source.map((i) => last[i]);
    }
  }
  return turns;
}

function turnBack(mix) {
  const turns = makeTurns();
  const turn = (cube, name) => {
    let after = '';
    for (const i of turns[name]) after += cube[i];
    return after;
  };
  let cube = [...SIDES].map((side) => side.repeat(4)).join(''), done = '';
  for (const name of mix) cube = turn(cube, name);        //@ mix
  for (let s = 0; s < 6; s++) {                           // the corner at 0, 8 and 16 stays
    const colour = SIDES.indexOf(cube[(s >> 1) * 8]);     //@ goal
    done += SIDES[colour ^ (s % 2)].repeat(4);            //@ goal
  }

  if (cube === done) return [];                           //@ none
  const ways = [new Map([[cube, []]]), new Map([[done, []]])];   //@ begin
  const layers = [[cube], [done]];                        //@ begin
  while (true) {
    const k = layers[0].length <= layers[1].length ? 0 : 1;   //@ side
    const fresh = [];
    for (const now of layers[k]) {
      for (const name of NINE) {
        const after = turn(now, name);                    //@ turn
        if (ways[k].has(after)) continue;
        const back = name[0] + (4 - name[1]), way = ways[k].get(now);   //@ keep
        ways[k].set(after, k ? [back, ...way] : [...way, name]);   //@ keep
        fresh.push(after);                                //@ keep
        if (ways[1 - k].has(after))
          return [...ways[0].get(after), ...ways[1].get(after)];   //@ meet
      }
    }
    layers[k] = fresh;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static final String SIDES = "LRDUBF";                   // opposite sides stand together
  static final String[] NINE = {"R1", "R2", "R3", "U1", "U2", "U3", "F1", "F2", "F3"};
  static Map<String, int[]> turns;

  static int[] point(int i) {                             // cell i, four for each side
    int a = i / 8;
    int[] p = new int[3];
    p[a] = (i & 4) > 0 ? 2 : -2;
    p[(a + 1) % 3] = (i & 2) > 0 ? 1 : -1;
    p[(a + 2) % 3] = (i & 1) > 0 ? 1 : -1;
    return p;
  }

  static void makeTurns() {
    turns = new HashMap<>();
    for (int s = 0; s < 6; s++) {
      int axis = s / 2, sign = s % 2 == 1 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3;
      int[] source = new int[24], table = new int[24];
      for (int i = 0; i < 24; i++) {
        int[] p = point(i);
        if (p[axis] * sign > 0) {                         // this cell moves with the side
          int old = p[b];
          p[b] = sign * p[c];
          p[c] = -sign * old;
        }
        for (int k = 0; k < 24; k++) if (Arrays.equals(point(k), p)) source[k] = i;
        table[i] = i;
      }
      for (int times = 1; times <= 3; times++) {
        int[] next = new int[24];
        for (int i = 0; i < 24; i++) next[i] = table[source[i]];
        table = next;
        turns.put(SIDES.charAt(s) + "" + times, table);
      }
    }
  }

  static String turn(String cube, String name) {
    char[] after = new char[24];
    int[] table = turns.get(name);
    for (int i = 0; i < 24; i++) after[i] = cube.charAt(table[i]);
    return new String(after);
  }

  static String[] turnBack(String[] mix) {
    makeTurns();
    String cube = "LLLLRRRRDDDDUUUUBBBBFFFF", done = "";
    for (String name : mix) cube = turn(cube, name);      //@ mix
    for (int s = 0; s < 6; s++) {                         // the corner at 0, 8 and 16 stays
      int colour = SIDES.indexOf(cube.charAt(s / 2 * 8)); //@ goal
      done += SIDES.substring(colour ^ s % 2, (colour ^ s % 2) + 1).repeat(4);   //@ goal
    }

    if (cube.equals(done)) return new String[0];          //@ none
    List<Map<String, String>> ways = List.of(new HashMap<>(), new HashMap<>());   //@ begin
    ways.get(0).put(cube, "");                            //@ begin
    ways.get(1).put(done, "");                            //@ begin
    List<List<String>> layers = new ArrayList<>(List.of(List.of(cube), List.of(done)));
    while (true) {
      int k = layers.get(0).size() <= layers.get(1).size() ? 0 : 1;   //@ side
      List<String> fresh = new ArrayList<>();
      for (String now : layers.get(k)) {
        for (String name : NINE) {
          String after = turn(now, name);                 //@ turn
          if (ways.get(k).containsKey(after)) continue;
          String back = name.charAt(0) + "" + (char) ('1' + '3' - name.charAt(1));   //@ keep
          String way = ways.get(k).get(now);              //@ keep
          ways.get(k).put(after, k == 1 ? back + " " + way : way + name + " ");   //@ keep
          fresh.add(after);                               //@ keep
          if (ways.get(1 - k).containsKey(after))
            return (ways.get(0).get(after) + ways.get(1).get(after)).split(" ");   //@ meet
        }
      }
      layers.set(k, fresh);
    }
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

const string SIDES = "LRDUBF";                            // opposite sides stand together
const vector<string> NINE = {"R1", "R2", "R3", "U1", "U2", "U3", "F1", "F2", "F3"};
unordered_map<string, array<int, 24>> turns;

array<int, 3> point(int i) {                              // cell i, four for each side
  int a = i / 8;
  array<int, 3> p;
  p[a] = i & 4 ? 2 : -2;
  p[(a + 1) % 3] = i & 2 ? 1 : -1;
  p[(a + 2) % 3] = i & 1 ? 1 : -1;
  return p;
}

void makeTurns() {
  for (int s = 0; s < 6; s++) {
    int axis = s / 2, sign = s % 2 ? 1 : -1, b = (axis + 1) % 3, c = (axis + 2) % 3;
    array<int, 24> source, table;
    for (int i = 0; i < 24; i++) {
      array<int, 3> p = point(i), q = p;
      if (p[axis] * sign > 0) {                           // this cell moves with the side
        q[b] = sign * p[c];
        q[c] = -sign * p[b];
      }
      for (int k = 0; k < 24; k++) if (point(k) == q) source[k] = i;
      table[i] = i;
    }
    for (char times : {'1', '2', '3'}) {
      array<int, 24> old = table;
      for (int i = 0; i < 24; i++) table[i] = old[source[i]];
      turns[string{SIDES[s], times}] = table;
    }
  }
}

string turn(const string& cube, const string& name) {
  string after = cube;
  const array<int, 24>& table = turns[name];
  for (int i = 0; i < 24; i++) after[i] = cube[table[i]];
  return after;
}

vector<string> turnBack(const vector<string>& mix) {
  makeTurns();
  string cube = "LLLLRRRRDDDDUUUUBBBBFFFF", done;
  for (const string& name : mix) cube = turn(cube, name); //@ mix
  for (int s = 0; s < 6; s++) {                           // the corner at 0, 8 and 16 stays
    int colour = SIDES.find(cube[s / 2 * 8]);             //@ goal
    done += string(4, SIDES[colour ^ (s % 2)]);           //@ goal
  }

  if (cube == done) return {};                            //@ none
  unordered_map<string, vector<string>> ways[2] = {{{cube, {}}}, {{done, {}}}};   //@ begin
  vector<string> layers[2] = {{cube}, {done}};            //@ begin
  while (true) {
    int k = layers[0].size() <= layers[1].size() ? 0 : 1; //@ side
    vector<string> fresh;
    for (const string& now : layers[k]) {
      for (const string& name : NINE) {
        string after = turn(now, name);                   //@ turn
        if (ways[k].count(after)) continue;
        vector<string> way = ways[k][now];                //@ keep
        char back = '1' + '3' - name[1];                  //@ keep
        if (k == 1) way.insert(way.begin(), string{name[0], back});   //@ keep
        else way.push_back(name);                         //@ keep
        ways[k][after] = way;                             //@ keep
        fresh.push_back(after);                           //@ keep
        if (!ways[1 - k].count(after)) continue;
        vector<string> both = ways[0][after], rest = ways[1][after];   //@ meet
        both.insert(both.end(), rest.begin(), rest.end());   //@ meet
        return both;                                      //@ meet
      }
    }
    layers[k] = fresh;
  }
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Goes back turn by turn', js: `
function turnBack(mix) {
  return mix.map((name) => name[0] + (4 - name[1])).reverse();
}
` },
    { name: 'Wants each colour back on its old side', js: SOLVER.replace('if (s % 2) names', 'names').replace(/const done = .*/, 'const done = start;') },
    { name: 'Counts a half turn as two', js: SOLVER.replace("sides[s] + '1', sides[s] + '2', sides[s] + '3'", "sides[s] + '1', sides[s] + '3'") },
    { name: 'Does not take back the second walk', js: SOLVER.replace('[undo(name), ...ways[1].get(now)]', '[name, ...ways[1].get(now)]') },
    { name: 'Turns R instead of L when mixing', js: SOLVER.replace('mix.reduce((now, name) => turn(now, name), start)', "mix.reduce((now, name) => turn(now, ({ L: 'R', D: 'U', B: 'F' }[name[0]] ?? name[0]) + name[1]), start)") },
  ],
  mistakes: [
    { title: 'Undoing the mix one by one', text: 'That always brings the cube in order, but seldom by the shortest way. Several turns of one side can be joined, and turning two opposite sides is as good as turning one of them. Only a search over the positions finds the fewest.', wrong: 'Goes back turn by turn', shows: { mix: ['U1', 'D1'] } },
    { title: 'The cube has to lie as before', text: 'The task asks for one colour on each side, not for the old colour. If you wait for the old one, a cube that was only turned in the hand seems to be mixed, and other answers get too long.', wrong: 'Wants each colour back on its old side', shows: { mix: ['R1', 'L3'] } },
    { title: 'The second walk is read forwards', text: 'The second walk leads away from the order. To get back you need its turns from the last to the first, and each of them the other way round: 1 becomes 3, and 3 becomes 1.', wrong: 'Does not take back the second walk', shows: { mix: ['R1', 'U1'] } },
    { title: 'L is replaced by R while mixing', text: 'A turn of the left side leaves the same cube as a turn of the right side, only it lies differently in the hand. An answer found for the one then turns other sides of the real one. So mix with all six sides, and use three of them in the search only.', wrong: 'Turns R instead of L when mixing', shows: { mix: ['U1', 'L1'] } },
  ],
  questions: [
    { q: 'Why can I leave out L, D and B when I search?', a: 'Between the left and the right half only one thing counts: how far they are turned against each other. R can set each of these positions as well as L. The same is true for up and down and for front and back. That makes nine turns instead of eighteen, and one corner that never moves.' },
    { q: 'How do I know the colours of the other three sides?', a: 'The fixed corner shows the colours of left, down and back. Corners are only moved and twisted, never taken apart, so opposite colours stay opposite: what faced the left colour at the beginning has to be on the right.' },
    { q: 'Is 11 really enough for every position?', a: 'Yes. One walk over all 3,674,160 positions shows it: 2,644 of them need 11 turns, and none needs more.' },
    { q: 'Can the cube be written shorter than with 24 letters?', a: 'Yes, by its seven moving corners. They can stand in 5,040 orders, and their twists can be chosen in 729 ways. Both together are one number below 3,674,160. That is faster, but the turns are harder to write down.' },
    { q: 'Why go on with the walk that has fewer new cubes?', a: 'The work is done at the new cubes, nine turns for each. If you always take the smaller group, neither circle gets much larger than the other, and that keeps the sum of both small.' },
  ],
  related: ['word-ladder', 'slide-fifteen-tiles-into-order', 'search-with-a-sense-of-direction', 'selections-that-can-be-halved'],
}
