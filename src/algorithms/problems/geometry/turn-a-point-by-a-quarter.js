const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const way = ([x, y]) => [x && `${Math.abs(x)} to the ${x < 0 ? 'left' : 'right'}`, y && `${Math.abs(y)} ${y < 0 ? 'down' : 'up'}`].filter(Boolean).join(' and ')
const quarter = ([x, y], [a, b, side]) => [a - side * (y - b) + 0, b + side * (x - a) + 0]
const ROOM = { room: { type: 'plane', label: 'the floor, seen from above' } }
// All places of the lamp so far, then the peg. Lines show the last turn
function room(path, peg, { look = 'now', tone = {} } = {}) {
  const points = [], add = (p) => { const i = points.findIndex((q) => q[0] === p[0] && q[1] === p[1]); return i < 0 ? points.push(p) - 1 : i }
  const at = path.map(add), last = at[at.length - 1], before = at[at.length - 2]
  const centre = peg ? add([peg[0], peg[1]]) : -1, lines = at.slice(1, peg ? -1 : undefined).map((to, i) => [at[i], to, 'gone']).filter(([i, j]) => i !== j)
  if (peg && at.length > 1) lines.push([centre, before, 'pair'], [centre, last, look])
  const key = ([i, j]) => `${Math.min(i, j)} ${Math.max(i, j)}`, last1 = new Map(lines.filter(([i, j]) => i !== j).map((l) => [key(l), l]))
  return { points, lines: [...last1.values()], tone: { ...(peg ? { kept: [centre], pair: at.length > 1 && before !== last ? [before] : [] } : {}), [look]: [last], ...tone } }
}

export default {
  rank: 30003,
  title: 'Turn a point by a quarter',
  known: ['rotation matrix'],
  also: ['rotate a point by 90 degrees', 'rotate around a centre', 'sequence of quarter turns', 'rotation about a point'],
  level: 'easy',
  sections: ['matrices'],
  parts: { geometry: 'turning-and-sweeping', matrices: 'rotate-and-transform' },
  tags: ['geometry', 'maths', 'simulation'],
  topics: [],
  about: 'A point is turned 100,000 times by a quarter, each time around another centre. Where does it end?',

  task: [
    'A chest is too heavy to be lifted. To move it, somebody hammers a peg into the floor, leans the chest against it and turns everything by a quarter around this peg. Then comes the next peg.',
    'On the chest stands a `lamp` at the place `[x, y]`. `turns` holds the turns in their order, each one as `[a, b, side]`: the peg is at (a, b), and `side` is 1 for a quarter to the left, against the clock, and -1 for a quarter to the right.',
    'Seen from above, x grows to the right and y grows upwards. Return the place `[x, y]` of the lamp after all turns.',
  ],
  call: {
    name: 'moveLamp',
    takes: {
      lamp: { type: 'int[]', label: 'Place of the lamp', min: -1000000, max: 1000000, least: 2, upTo: 2, most: 2 },
      turns: { type: 'int[][]', label: 'Turns', min: -1000000, max: 1000000, least: 0, upTo: 100000, wide: 3, most: 4 },
    },
    gives: 'long[]',
    valid({ turns }) {
      if (turns.some((t) => t.length !== 3)) return 'Every turn needs three numbers: a, b and side.'
      if (turns.some((t) => Math.abs(t[2]) !== 1)) return 'The side has to be 1 or -1.'
    },
  },
  examples: [
    { in: { lamp: [4, 1], turns: [[2, 2, 1], [6, 3, -1], [7, 8, 1]] }, out: [9, 8], why: 'The lamp goes from (4, 1) to (3, 4), then to (7, 6), and the last turn brings it to (9, 8).' },
    { in: { lamp: [-2, 5], turns: [[1, 1, -1], [1, 1, -1]] }, out: [4, -3], why: 'Two quarters around the same peg are half a turn. The lamp ends exactly on the other side of (1, 1).' },
    { in: { lamp: [6, -4], turns: [] }, out: [6, -4], why: 'Nobody turns the chest, so the lamp stays where it is.' },
  ],
  limits: [
    { is: '0 to 100,000 turns', so: 'One pass is enough. Every turn takes the same few steps.' },
    { is: 'All places from -1,000,000 to 1,000,000', so: 'The lamp can get far beyond them, to more than 100 billion. So its place needs 64 bits.' },
  ],
  hints: [
    'First take the peg (0, 0). Draw the points (3, 1) and (1, 3) and turn them by a quarter to the left. What happens to the two numbers?',
    'For another peg look at the way from the peg to the lamp instead of the place of the lamp. Turn this way, and go it from the peg.',
  ],
  asks: {
    views: ROOM,
    *steps({ lamp, turns }) {
      const path = [lamp]
      yield { say: 'The lamp stands at (4, 1). Three pegs follow one after the other.', room: room(path, null) }
      for (const t of turns) {
        path.push(quarter(path[path.length - 1], t))
        const end = path.length > turns.length
        yield { say: `A quarter to the ${t[2] > 0 ? 'left' : 'right'} around the peg at ${name(t)} brings it to ${name(path[path.length - 1])}.${end ? ' That is the answer.' : ''}`, room: room(path, t, { look: end ? 'good' : 'now' }) }
      }
    },
  },
  hidden: [
    { name: 'The peg at (0, 0)', in: { lamp: [5, -2], turns: [[0, 0, 1]] }, breaks: 'Overwriting x and then using it for y. That gives (2, 2) instead of (2, 5).', catches: ['Overwrites x too early', 'Turns to the wrong side'] },
    { name: 'The lamp stands on the peg', in: { lamp: [3, 7], turns: [[3, 7, -1], [3, 7, 1]] }, breaks: 'Moving a lamp that is right on the peg. Its way from the peg is 0, whatever the turn is.', catches: ['Forgets to go back from the peg'] },
    { name: 'Four quarters', in: { lamp: [-6, 2], turns: [[1, -3, -1], [1, -3, -1], [1, -3, -1], [1, -3, -1]] }, breaks: 'A small mistake that adds up. Four quarters around one peg bring the lamp back to (−6, 2).', catches: ['Overwrites x too early'] },
    { name: 'There and back', in: { lamp: [9, 4], turns: [[-2, 5, 1], [8, -1, -1]] }, breaks: 'Cancelling a left turn with a right one. Around two different pegs they shift the lamp.', catches: ['Cancels left and right turns'] },
    { name: 'Only to the right', in: { lamp: [0, 3], turns: [[4, -4, -1]] }, breaks: 'Left and right taken for each other. To the left the lamp would end at (−3, −8).', catches: ['Turns to the wrong side', 'Always turns around (0, 0)'] },
    { name: 'Corners of the floor', in: { lamp: [-1000000, 1000000], turns: [[1000000, -1000000, 1], [-1000000, 1000000, -1]] }, breaks: 'The largest places. Already the first turn brings the lamp to (−1,000,000, −3,000,000), far off the floor.', catches: ['Cancels left and right turns'] },
    { name: 'A thousand turns', size: 1000, make: (r, n) => ({ lamp: [17, -5], turns: range(0, n).map(() => [r.int(-50, 50), r.int(-50, 50), r.pick([1, -1])]) }), breaks: 'Sine and cosine. The cosine of a quarter turn comes out as 0.00000000000000006, and a number that is cut off then loses 1 here and there.', catches: ['Cuts off the results of sine and cosine'] },
    { name: 'Just beyond 32 bits', size: 1200, make: (r, n) => ({ lamp: [0, 0], turns: range(0, n).map((i) => (i % 2 ? [-1000000, 1000000, -1] : [1000000, -1000000, 1])) }), breaks: 'Places in 32 bits. Each pair of turns shifts the lamp by 4,000,000 to the left. After 600 pairs that is 2.4 billion.', catches: ['Keeps the place in 32 bits'] },
    { name: 'Largest size, always further away', size: 100000, make: (r, n) => ({ lamp: [1000000, -1000000], turns: range(0, n).map((i) => (i % 2 ? [-1000000, -1000000, -1] : [1000000, 1000000, 1])) }), breaks: 'Places in 32 bits. Here each pair of turns shifts the lamp down by 4,000,000, and there are 50,000 pairs.', catches: ['Keeps the place in 32 bits'] },
    { name: 'Largest size, in half turns', size: 100000, make: (r, n) => ({ lamp: [7, -7], turns: range(0, n).map((i) => (i % 4 < 2 ? [1000000, 1000000, 1] : [-1000000, -1000000, 1])) }), want: ({ turns }) => { let p = [7, -7]; for (let k = 0; k < turns.length % 4; k++) p = quarter(p, [1000000, 1000000, 1]); const all = Math.floor(turns.length / 4) * 4000000; return turns.length % 4 === 0 ? [p[0] - all, p[1] - all] : undefined }, breaks: 'Turns that only go to the left and still carry the lamp away. Two quarters around each of two pegs shift it by 4,000,000 to the left and down.', catches: ['Keeps the place in 32 bits', 'Cancels left and right turns'] },
    { name: 'Largest size, around one peg', size: 100000, make: (r, n) => ({ lamp: [-999, 123456], turns: range(0, n).map(() => [777, -777, 1]) }), want: ({ turns }) => { let p = [-999, 123456]; for (let k = 0; k < turns.length % 4; k++) p = quarter(p, turns[0]); return p }, breaks: 'Mistakes that add up. 100,000 quarters are 25,000 full rounds, so the lamp is back where it was.', catches: ['Overwrites x too early', 'Cuts off the results of sine and cosine'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'A mistake in only one of the cases. Here are turns to both sides, pegs in all four corners, and a lamp far off the floor.', catches: ['Cancels left and right turns', 'Cuts off the results of sine and cosine'] },
  ],
  random(r, n) {
    if (n) return { lamp: [r.int(-1000000, 1000000), r.int(-1000000, 1000000)], turns: range(0, n).map(() => [r.int(-1000000, 1000000), r.int(-1000000, 1000000), r.pick([1, -1])]) }
    return { lamp: [r.int(-6, 9), r.int(-6, 9)], turns: range(0, r.int(1, 4)).map(() => [r.int(-5, 9), r.int(-5, 9), r.pick([1, -1])]) }
  },
  worst: (n) => ({ lamp: [3, 5], turns: range(0, n).map((i) => [(i * 37) % 1001, (i * 53) % 997, i % 3 ? 1 : -1]) }),

  approaches: [
    {
      id: 'turn-after-turn',
      name: 'Move the lamp turn after turn',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two subtractions, a swap and two additions for each turn. For 100,000 turns that is half a million small steps.',
      idea: [
        'Do not look at the place of the lamp, but at the way from the peg to it: `dx` across and `dy` up.',
        'A quarter to the left makes across into up, and up into across to the other side. So the way (dx, dy) becomes (−dy, dx). To the right it becomes (dy, −dx).',
        'Go the new way from the peg, and you are at the new place of the lamp. Compute both numbers before you store one of them, as both need the old ones.',
      ],
      right: 'Turning keeps the distance from the peg, and (−dy, dx) is as long as (dx, dy). Their dot product is −dx · dy + dy · dx = 0, so there is a right angle between them. That leaves only left or right, and the way (1, 0) becomes (0, 1), which points up. So it is the turn to the left.',
      use: 'For one point, or if you need its place after every single turn.',
      views: ROOM,
      *steps({ lamp, turns }) {
        const path = [lamp]
        yield { at: 'begin', say: `The lamp begins at ${name(lamp)}.`, vars: { x: lamp[0], y: lamp[1] }, room: room(path, null) }
        for (const t of turns) {
          const [x, y] = path[path.length - 1], dx = x - t[0], dy = y - t[1], left = t[2] > 0, next = quarter([x, y], t)
          yield { at: 'way', say: dx || dy ? `The peg is at ${name(t)}. From there the lamp is ${way([dx, dy])}.` : `The peg is at ${name(t)}, right under the lamp.`, vars: { x, y, dx, dy }, room: room([...path, [x, y]], t) }
          path.push(next)
          yield { at: left ? 'left' : 'right', say: dx || dy ? `Turned to the ${left ? 'left' : 'right'} this is ${way([next[0] - t[0], next[1] - t[1]])}. So the lamp gets to ${name(next)}.` : 'The turn does not move it.', vars: { x: next[0], y: next[1], dx, dy }, room: room(path, t) }
        }
        const end = path[path.length - 1]
        yield { at: 'end', say: `There are no more turns. The lamp is at ${name(end)}.`, vars: { x: end[0], y: end[1] }, room: room(path, null, { look: 'good' }) }
        return end
      },
      code: {
        python: `
def move_lamp(lamp, turns):
    x, y = lamp                                              #@ begin
    for a, b, side in turns:
        dx, dy = x - a, y - b                                #@ way
        if side == 1:
            x, y = a - dy, b + dx                            #@ left
        else:
            x, y = a + dy, b - dx                            #@ right
    return [x, y]                                            #@ end
`,
        js: `
function moveLamp(lamp, turns) {
  let [x, y] = lamp;                                         //@ begin
  for (const [a, b, side] of turns) {
    const dx = x - a, dy = y - b;                            //@ way
    if (side === 1) {
      x = a - dy;                                            //@ left
      y = b + dx;                                            //@ left
    } else {
      x = a + dy;                                            //@ right
      y = b - dx;                                            //@ right
    }
  }
  return [x, y];                                             //@ end
}
`,
        java: `
class Solution {
  static long[] moveLamp(int[] lamp, int[][] turns) {
    long x = lamp[0], y = lamp[1];                           //@ begin
    for (int[] t : turns) {
      long dx = x - t[0], dy = y - t[1];                     //@ way
      if (t[2] == 1) {
        x = t[0] - dy;                                       //@ left
        y = t[1] + dx;                                       //@ left
      } else {
        x = t[0] + dy;                                       //@ right
        y = t[1] - dx;                                       //@ right
      }
    }
    return new long[] {x, y};                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> moveLamp(const vector<int>& lamp, const vector<vector<int>>& turns) {
  long long x = lamp[0], y = lamp[1];                        //@ begin
  for (const auto& t : turns) {
    long long dx = x - t[0], dy = y - t[1];                  //@ way
    if (t[2] == 1) {
      x = t[0] - dy;                                         //@ left
      y = t[1] + dx;                                         //@ left
    } else {
      x = t[0] + dy;                                         //@ right
      y = t[1] - dx;                                         //@ right
    }
  }
  return {x, y};                                             //@ end
}
`,
      },
    },
    {
      id: 'all-turns-in-one',
      name: 'Put all turns into one motion',
      time: 'O(n)', space: 'O(1)',
      cost: 'A few additions for each turn, and after that three more steps for the lamp. Every further lamp on the same chest costs only these three.',
      idea: [
        'After any number of quarter turns the floor as a whole has done two things: it was turned by 0, 1, 2 or 3 quarters, and it was shifted. So two facts describe everything: how many quarters, and where the place (0, 0) has gone.',
        'Count the quarters, 1 for each turn to the left and −1 for each to the right. Only the rest when dividing by 4 matters.',
        'Follow the place (0, 0) through all turns as if a lamp stood there. At the end turn the real lamp by the counted quarters around (0, 0), and add the place to which (0, 0) was moved.',
      ],
      right: 'The way from (0, 0) to the lamp is fixed to the chest. A turn around any peg changes its direction by a quarter and nothing else, as both ends turn together. So at the end this way has been turned by the sum of all quarters, and it begins where (0, 0) has arrived.',
      use: 'When many points make the same motion, such as all corners of a drawing. One pass over the turns is enough for all of them.',
      views: ROOM,
      *steps({ lamp, turns }) {
        const path = [[0, 0]]
        let quarters = 0
        yield { at: 'begin', say: 'Forget the lamp for now. Follow the place (0, 0) and count the quarters.', vars: { u: 0, v: 0, quarters }, room: room(path, null) }
        for (const t of turns) {
          const next = quarter(path[path.length - 1], t)
          path.push(next)
          quarters = (quarters + t[2] + 4) % 4
          yield { at: ['count', t[2] > 0 ? 'left' : 'right'], say: `A quarter to the ${t[2] > 0 ? 'left' : 'right'} around ${name(t)}. What was at (0, 0) is at ${name(next)} now, and the floor is turned by ${quarters} ${quarters === 1 ? 'quarter' : 'quarters'}.`, vars: { u: next[0], v: next[1], quarters }, room: room(path, t) }
        }
        let p = lamp
        for (let k = 0; k < quarters; k++) p = quarter(p, [0, 0, 1])
        const [u, v] = path[path.length - 1], end = [u + p[0], v + p[1]]
        yield { at: quarters ? ['lamp', 'turn'] : 'lamp', say: `Now the lamp. ${name(lamp)}, turned by ${quarters} ${quarters === 1 ? 'quarter' : 'quarters'} around (0, 0), is ${name(p)}.`, vars: { x: p[0], y: p[1], u, v, quarters }, room: room([lamp, p], [0, 0]) }
        yield { at: 'end', say: `Added to ${name([u, v])} that makes ${name(end)}. This is where the lamp stands at the end.`, vars: { x: p[0], y: p[1], u, v }, room: room([[u, v], end], null, { look: 'good' }) }
        return end
      },
      code: {
        python: `
def move_lamp(lamp, turns):
    u = v = quarters = 0                 # where (0, 0) goes            #@ begin
    for a, b, side in turns:
        quarters += side                                     #@ count
        if side == 1:
            u, v = a + b - v, b - a + u                      #@ left
        else:
            u, v = a - b + v, b + a - u                      #@ right
    x, y = lamp                                              #@ lamp
    for _ in range(quarters % 4):
        x, y = -y, x                                         #@ turn
    return [u + x, v + y]                                    #@ end
`,
        js: `
function moveLamp(lamp, turns) {
  let u = 0, v = 0, quarters = 0;        // where (0, 0) goes           //@ begin
  for (const [a, b, side] of turns) {
    quarters = (quarters + side + 4) % 4;                    //@ count
    if (side === 1) {
      [u, v] = [a + b - v, b - a + u];                       //@ left
    } else {
      [u, v] = [a - b + v, b + a - u];                       //@ right
    }
  }
  let [x, y] = lamp;                                         //@ lamp
  for (let k = 0; k < quarters; k++) {
    [x, y] = [-y, x];                                        //@ turn
  }
  return [u + x, v + y];                                     //@ end
}
`,
        java: `
class Solution {
  static long[] moveLamp(int[] lamp, int[][] turns) {
    long u = 0, v = 0;                   // where (0, 0) goes           //@ begin
    int quarters = 0;                                        //@ begin
    for (int[] t : turns) {
      quarters = (quarters + t[2] + 4) % 4;                  //@ count
      long before = u;
      if (t[2] == 1) {
        u = t[0] + t[1] - v;                                 //@ left
        v = t[1] - t[0] + before;                            //@ left
      } else {
        u = t[0] - t[1] + v;                                 //@ right
        v = t[1] + t[0] - before;                            //@ right
      }
    }
    long x = lamp[0], y = lamp[1];                           //@ lamp
    for (int k = 0; k < quarters; k++) {
      long before = x;                                       //@ turn
      x = -y;                                                //@ turn
      y = before;                                            //@ turn
    }
    return new long[] {u + x, v + y};                        //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<long long> moveLamp(const vector<int>& lamp, const vector<vector<int>>& turns) {
  long long u = 0, v = 0;                // where (0, 0) goes           //@ begin
  int quarters = 0;                                          //@ begin
  for (const auto& t : turns) {
    quarters = (quarters + t[2] + 4) % 4;                    //@ count
    long long before = u;
    if (t[2] == 1) {
      u = t[0] + t[1] - v;                                   //@ left
      v = t[1] - t[0] + before;                              //@ left
    } else {
      u = t[0] - t[1] + v;                                   //@ right
      v = t[1] + t[0] - before;                              //@ right
    }
  }
  long long x = lamp[0], y = lamp[1];                        //@ lamp
  for (int k = 0; k < quarters; k++) {
    swap(x, y);                                              //@ turn
    x = -x;                                                  //@ turn
  }
  return {u + x, v + y};                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Overwrites x too early',
      js: `
function moveLamp([x, y], turns) {
  for (const [a, b, side] of turns) {
    x = a - side * (y - b);
    y = b + side * (x - a);
  }
  return [x, y];
}
`,
    },
    {
      name: 'Turns to the wrong side',
      js: `
function moveLamp([x, y], turns) {
  for (const [a, b, side] of turns) [x, y] = [a + side * (y - b), b - side * (x - a)];
  return [x, y];
}
`,
    },
    {
      name: 'Forgets to go back from the peg',
      js: `
function moveLamp([x, y], turns) {
  for (const [a, b, side] of turns) [x, y] = [side * (b - y), side * (x - a)];
  return [x, y];
}
`,
    },
    {
      name: 'Always turns around (0, 0)',
      js: `
function moveLamp([x, y], turns) {
  for (const [, , side] of turns) [x, y] = [-side * y, side * x];
  return [x, y];
}
`,
    },
    {
      name: 'Cancels left and right turns',
      js: `
function moveLamp([x, y], turns) {
  let quarters = 0, last = [0, 0];
  for (const [a, b, side] of turns) { quarters += side; last = [a, b]; }
  for (let k = ((quarters % 4) + 4) % 4; k > 0; k--) [x, y] = [last[0] - (y - last[1]), last[1] + (x - last[0])];
  return [x, y];
}
`,
    },
    {
      name: 'Cuts off the results of sine and cosine',
      js: `
function moveLamp([x, y], turns) {
  for (const [a, b, side] of turns) {
    const c = Math.cos((side * Math.PI) / 2), s = Math.sin((side * Math.PI) / 2), dx = x - a, dy = y - b;
    x = Math.trunc(a + dx * c - dy * s);
    y = Math.trunc(b + dx * s + dy * c);
  }
  return [x, y];
}
`,
    },
    {
      name: 'Keeps the place in 32 bits',
      js: `
function moveLamp([x, y], turns) {
  for (const [a, b, side] of turns) [x, y] = [(a - side * (y - b)) | 0, (b + side * (x - a)) | 0];
  return [x, y];
}
`,
    },
  ],
  mistakes: [
    { title: 'One number too early', text: 'The new y needs the old x. If x is already overwritten, y comes out wrong. Keep the way from the peg in `dx` and `dy` first, and only then change the place.', wrong: 'Overwrites x too early', shows: { lamp: [5, -2], turns: [[0, 0, 1]] } },
    { title: 'Left and right', text: 'To the left (dx, dy) becomes (−dy, dx), to the right (dy, −dx). If you are not sure, try the way (1, 0): to the left it has to point up. On a screen y mostly grows downwards, and there the two change their roles.', wrong: 'Turns to the wrong side', shows: { lamp: [0, 3], turns: [[4, -4, -1]] } },
    { title: 'Not coming back from the peg', text: 'Swapping the numbers turns the way that leads from the peg to the lamp. To get a place again, the peg has to be added. Without it the result is as if the peg were at (0, 0).', wrong: 'Forgets to go back from the peg', shows: { lamp: [3, 7], turns: [[3, 7, 1]] } },
    { title: 'A left and a right turn do not cancel', text: 'They only do around the same peg. Around two pegs the chest looks in the old direction again, but it stands somewhere else. That is exactly how heavy things are moved across a room.', wrong: 'Cancels left and right turns', shows: { lamp: [9, 4], turns: [[-2, 5, 1], [8, -1, -1]] } },
  ],
  questions: [
    { q: 'Why not use sine and cosine?', a: 'They are right for any angle, but the cosine of a quarter turn is not exactly 0 in a computer. Each turn then adds a tiny error, and after many turns the place is no longer a whole number. For quarters a swap and a sign are exact and faster.' },
    { q: 'What does this have to do with a matrix?', a: 'A turn is a small table of numbers with which x and y are multiplied. For a quarter to the left it is 0, −1 in the first row and 1, 0 in the second. Turning twice means multiplying the table by itself, and four times gives back the table that changes nothing.' },
    { q: 'Can every position of the chest be undone with one single turn?', a: 'If it was turned by 1, 2 or 3 quarters, yes: there is always one place that did not move, and turning back around it is enough. If the quarters add up to 0, it was only shifted. Then no single turn helps, and you need two.' },
  ],
  related: ['is-there-a-mirror', 'most-points-within-sight', 'pointed-right-or-blunt'],
}
