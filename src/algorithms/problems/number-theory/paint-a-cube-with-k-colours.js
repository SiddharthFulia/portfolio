const P = 1000003
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const shown = (n) => n.toLocaleString('en-US')
const times = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const up = (k, e) => `${k}${[...`${e}`].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')}`

// Places 0 to 5 are the sides top, front, right, back, left, bottom. Places 6 to 13 are the corners, four above and the four below them.
// A move says where each place goes: SPIN turns the cube on the table, TIP tips it over to the front.
const SPIN = [0, 2, 3, 4, 1, 5, 7, 8, 9, 6, 11, 12, 13, 10], TIP = [1, 5, 2, 0, 4, 3, 10, 11, 7, 6, 13, 12, 8, 9]
const then = (first, second) => first.map((place) => second[place])
const TURNS = (() => { const turns = [range(0, 14)]; for (const turn of turns) for (const move of [SPIN, TIP]) { const next = then(turn, move); if (!turns.some((t) => t.join() === next.join())) turns.push(next) } return turns })()
// For each place the number of its loop, the sides and the corners counted apart
const loopsOf = (turn) => { const out = Array(14).fill(-1); for (const part of [range(0, 6), range(6, 14)]) { let c = 0; for (const start of part) { if (out[start] >= 0) continue; for (let p = start; out[p] < 0; p = turn[p]) out[p] = c; c++ } } return out }
const sizes = (turn) => { const l = loopsOf(turn); return [Math.max(...l.slice(0, 6)) + 1, Math.max(...l.slice(6)) + 1] }
// How many turns, loops of sides, loops of corners. A turn to show for each kind
const KINDS = [[1, 6, 8], [6, 3, 2], [3, 4, 4], [8, 2, 4], [6, 3, 4]]
const ONE = [TURNS[0], SPIN, then(SPIN, SPIN), ...KINDS.slice(3).map(([, a, b]) => TURNS.find((t) => `${sizes(t)}` === `${[a, b]}`))]
const alone = ([, a, b], k, c) => BigInt(k) ** BigInt(a) * BigInt(c) ** BigInt(b)
const M = BigInt(24 * P)
const answerOf = ({ colours, beads }) => Number(KINDS.reduce((sum, kind) => sum + BigInt(kind[0]) * alone(kind, colours, beads), 0n) / 24n % BigInt(P))

const TONES = ['now', 'pair', 'good', 'kept']
const toned = (loops, part, place) => { const own = part.map((p) => loops[p]); if (Math.max(...own) > 3) return {}; return Object.fromEntries(TONES.map((t, i) => [t, part.filter((p) => loops[p] === i).map(place)])) }
const AT = [[0, 1], [1, 1], [1, 2], [1, 3], [1, 0], [2, 1]]
const net = (names, tone = {}) => { const rows = range(0, 3).map(() => Array(4).fill('')); AT.forEach(([r, c], i) => { rows[r][c] = names[i] }); return { rows, tone: { ...tone, gone: [[0, 0], [0, 2], [0, 3], [2, 0], [2, 2], [2, 3]] } } }
const cube = (names, tone = {}) => ({
  nodes: names, tone, pos: [0, 2.2].flatMap((y) => [[0, y + 1], [2.4, y + 1], [3.5, y], [1.1, y]]),
  edges: range(0, 4).flatMap((i) => [[i, (i + 1) % 4], [i + 4, ((i + 1) % 4) + 4], [i, i + 4]]),
})
const painted = (values) => ({ sides: net(values.slice(0, 6).map((v) => v + 1)), corners: cube(values.slice(6).map((v) => v + 1)) })
const looped = (turn) => { const l = loopsOf(turn); return { sides: net(l.slice(0, 6).map((c) => 'ABCDEF'[c]), toned(l, range(0, 6), (p) => AT[p])), corners: cube(l.slice(6).map((c) => 'ABCDEFGH'[c]), toned(l, range(6, 14), (p) => p - 6)) } }
const table = (rows, tone = {}) => ({ kinds: { rows: rows.length ? rows : [['', '', '']], top: ['turns', 'sides', 'beads'], tone } })
const VIEWS = { sides: { type: 'grid', label: 'the cube unfolded' }, corners: { type: 'graph', label: 'the beads on its corners' } }

// The last way in JavaScript, with a place for each slip
const quick = ({ kinds = KINDS, all = 24, m = '24 * P', end = 'total % M / 24' } = {}) => `
const P = 1000003, M = ${m};
const KINDS = ${JSON.stringify(kinds)};

function power(base, exponent) {
  let result = 1;
  for (let i = 0; i < exponent; i++) result = result * (base % M) % M;
  return result;
}

function differentCubes(colours, beads) {
  let total = 0;
  for (const [turns, sides, corners] of KINDS) {
    total += turns * (power(colours, sides) * power(beads, corners) % M);
  }
  return ${end};
}
`.replace('24 * P', `${all} * P`)

const findTurns = {
  python: `
P = 1000003
SPIN = [0, 2, 3, 4, 1, 5, 7, 8, 9, 6, 11, 12, 13, 10]
TIP = [1, 5, 2, 0, 4, 3, 10, 11, 7, 6, 13, 12, 8, 9]

def all_turns():
    turns = [list(range(14))]                    #@ start
    for turn in turns:
        for move in (SPIN, TIP):
            after = [move[place] for place in turn]   #@ grow
            if after not in turns:               #@ grow
                turns.append(after)              #@ grow
    return turns
`,
  js: `
const P = 1000003;
const SPIN = [0, 2, 3, 4, 1, 5, 7, 8, 9, 6, 11, 12, 13, 10];
const TIP = [1, 5, 2, 0, 4, 3, 10, 11, 7, 6, 13, 12, 8, 9];

function allTurns() {
  const turns = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]];   //@ start
  const seen = new Set([turns[0].join()]);       //@ start
  for (const turn of turns) {
    for (const move of [SPIN, TIP]) {
      const after = turn.map((place) => move[place]);   //@ grow
      if (seen.has(after.join())) continue;      //@ grow
      seen.add(after.join());                    //@ grow
      turns.push(after);                         //@ grow
    }
  }
  return turns;
}
`,
  java: `
class Solution {
  static final long P = 1000003;
  static final int[] SPIN = {0, 2, 3, 4, 1, 5, 7, 8, 9, 6, 11, 12, 13, 10};
  static final int[] TIP = {1, 5, 2, 0, 4, 3, 10, 11, 7, 6, 13, 12, 8, 9};

  static List<int[]> allTurns() {
    List<int[]> turns = new ArrayList<>();       //@ start
    turns.add(new int[] {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13});   //@ start
    for (int i = 0; i < turns.size(); i++) {
      for (int[] move : new int[][] {SPIN, TIP}) {
        int[] after = new int[14];               //@ grow
        for (int p = 0; p < 14; p++) after[p] = move[turns.get(i)[p]];   //@ grow
        boolean known = false;                   //@ grow
        for (int[] turn : turns) known |= Arrays.equals(turn, after);   //@ grow
        if (!known) turns.add(after);            //@ grow
      }
    }
    return turns;
  }
`,
  cpp: `
#include <algorithm>
#include <vector>
using namespace std;

const long long P = 1000003;
const vector<int> SPIN = {0, 2, 3, 4, 1, 5, 7, 8, 9, 6, 11, 12, 13, 10};
const vector<int> TIP = {1, 5, 2, 0, 4, 3, 10, 11, 7, 6, 13, 12, 8, 9};

vector<vector<int>> allTurns() {
  vector<vector<int>> turns = {{0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13}};   //@ start
  for (size_t i = 0; i < turns.size(); i++) {
    for (const vector<int>& move : {SPIN, TIP}) {
      vector<int> after(14);                     //@ grow
      for (int p = 0; p < 14; p++) after[p] = move[turns[i][p]];   //@ grow
      if (find(turns.begin(), turns.end(), after) == turns.end()) turns.push_back(after);   //@ grow
    }
  }
  return turns;
}
`,
}

export default {
  rank: 26012,
  title: 'Paint a cube with k colours',
  known: ["Burnside's lemma", 'Pólya enumeration', 'rotation group of the cube'],
  also: ['colourings of a cube up to rotation', 'colour the faces of a cube', 'colour the vertices of a cube', 'polya counting cube', 'painted dice'],
  level: 'hard',
  sections: ['geometry', 'dp-advanced'],
  parts: { 'number-theory': 'counting-what-looks-alike' },
  tags: ['counting', 'combinations', 'maths', 'remainders'],
  topics: [],
  about: 'Paint the sides of wooden cubes and put a bead on every corner. How many cubes stay different, however you turn them?',

  task: [
    'A toymaker has a pile of plain wooden cubes. Each of the six sides gets one of `colours` colours, and on each of the eight corners he glues a bead, which comes in `beads` kinds. Colours and beads may be used as often as he likes, and not all of them have to be used.',
    'Two cubes are the same if you can turn one in your hands so that it looks like the other, sides and beads together. A mirror image that no turn produces is another cube. Return how many different cubes there are. This number gets very large, so return its remainder by 1,000,003.',
  ],
  call: {
    name: 'differentCubes',
    takes: {
      colours: { type: 'int', label: 'Colours for the sides', min: 1, max: 1000000000, most: 9 },
      beads: { type: 'int', label: 'Kinds of beads', min: 1, max: 1000000000, most: 9 },
    },
    gives: 'int',
  },
  examples: [
    { in: { colours: 2, beads: 2 }, out: 776, why: 'There are 2¹⁴ = 16,384 ways to fill the 14 places. Most cubes can be turned so that they look different in 24 ways, but not all of them.' },
    { in: { colours: 1, beads: 3 }, out: 333, why: 'Only the beads differ here. 6,561 ways to place them, and 333 cubes.' },
    { in: { colours: 5, beads: 1 }, out: 800, why: 'All beads are alike, so only the sides count: 15,625 ways to paint them, and 800 cubes.' },
  ],
  limits: [
    { is: 'colours from 1 to 1,000,000,000', so: 'Nobody can go through all paintings. With both numbers at the top there are 10¹²⁶ of them.' },
    { is: 'beads from 1 to 1,000,000,000', so: 'The time must not depend on either number. What does not change is the cube.' },
  ],
  hints: [
    'In how many ways can a cube stand on the table? Six sides can lie below, and then it can still be turned. Each of these ways is a turn of the cube, and doing nothing is one of them.',
    'Take one turn and ask which paintings look the same after it. Where does each side go, and where does that one go? Which places must have the same colour?',
    'Every cube has 24 turns. Add up, for all turns, how many paintings they leave alone. How often is one and the same cube counted in this sum, whether it is regular or not?',
  ],
  asks: {
    views: VIEWS,
    *steps() {
      const spun = (v) => { const out = Array(14); v.forEach((x, p) => { out[SPIN[p]] = x }); return out }, tipped = (v) => { const out = Array(14); v.forEach((x, p) => { out[TIP[p]] = x }); return out }
      const first = [0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], other = [...first]
      other[6] = 0; other[8] = 1
      const look = (v, sides = {}, corners = {}) => { const p = painted(v); return { sides: { ...p.sides, tone: { ...p.sides.tone, ...sides } }, corners: { ...p.corners, tone: corners } } }
      const lit = (v) => [{ now: range(0, 6).filter((i) => v[i]).map((i) => AT[i]) }, { now: range(0, 8).filter((i) => v[i + 6]) }]
      yield { say: 'Two colours and two kinds of beads, both called 1 and 2. Here the front side and one of its corners have a 2.', vars: { colours: 2, beads: 2 }, ...look(first, ...lit(first)) }
      yield { say: 'Turn the cube on the table by a quarter. It looks different, but it is the same cube and counts once.', ...look(spun(first), ...lit(spun(first))) }
      yield { say: 'It may also be tipped over. Now the side with the 2 and its bead look down.', ...look(tipped(first), ...lit(tipped(first))) }
      yield { say: 'This one has the same sides and as many beads of each kind. But the bead is not at the side with the 2, so it is another cube.', ...look(other, { bad: [AT[1]] }, { bad: [2] }) }
      yield { say: 'Counted like this there are 776 cubes. Return the remainder by 1,000,003, and that is 776 as well.', vars: { answer: 776 }, ...look(Array(14).fill(0)) }
    },
  },
  hidden: [
    { name: 'Nothing to choose', in: { colours: 1, beads: 1 }, breaks: 'Dividing all paintings by 24 and rounding down. There is a single painting, and a 24th of it would be no cube at all.' },
    { name: 'Only the beads differ', in: { colours: 1, beads: 2 }, breaks: 'Calling a cube and its mirror image the same. With four beads of each kind there are two that no turn brings together.', catches: ['Takes mirror images for the same'] },
    { name: 'Only the sides differ', in: { colours: 4, beads: 1 }, breaks: 'Leaving out the turns around the edges, or counting each corner axis once. Then the sum is divided by too few turns.', catches: ['Takes mirror images for the same', 'Forgets the axes through the edges', 'Turns each corner axis only once'] },
    { name: 'Sides and beads together', in: { colours: 3, beads: 2 }, breaks: 'Counting sides and beads apart and multiplying. 57 · 23 is 1,311, but the two can be put together in many ways.', catches: ['Multiplies the two counts', 'Forgets to do nothing'] },
    { name: 'A sum beyond the prime', size: 12, make: (r, n) => ({ colours: n, beads: 5 }), want: () => 784997, breaks: 'Taking the remainder by 1,000,003 and dividing by 24 after that. What is left need not be a multiple of 24.', catches: ['paint-and-turn', 'Divides what is left by 24'] },
    { name: 'Powers with 28 digits', size: 100, make: (r, n) => ({ colours: n, beads: Math.max(1, n - 10) }), want: answerOf, breaks: 'Working out the powers as plain numbers. From 16 digits on JavaScript rounds them, and 64 bits run over.', catches: ['paint-and-turn'] },
    { name: 'A billion colours, one bead', size: 1000000000, make: (r, n) => ({ colours: n, beads: 1 }), want: answerOf, breaks: 'Painting all cubes, and powers with 55 digits that are rounded.', catches: ['paint-and-turn', 'Divides all paintings by 24'] },
    { name: 'One colour, a billion beads', size: 1000000000, make: (r, n) => ({ colours: 1, beads: n }), want: answerOf, breaks: 'Painting all cubes. Seventy-two zeros stand behind the 1 in the number of ways.', catches: ['paint-and-turn', 'Takes mirror images for the same'] },
    { name: 'As much of everything as possible', size: 1000000000, make: (r, n) => ({ colours: n, beads: n }), want: answerOf, breaks: 'Any loop over the colours, and a product of two remainders that no longer fits.', catches: ['paint-and-turn'] },
    { name: 'Many of both, by chance', size: 1000000000, make: 'random', want: answerOf, breaks: 'Painting all cubes, and dividing what is left by 24.', catches: ['paint-and-turn', 'Divides what is left by 24'] },
  ],
  random: (r, n) => {
    if (n) return { colours: r.int(1, n), beads: r.int(1, n) }
    const [colours, beads] = r.pick([[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [1, 2], [1, 3], [1, 4], [2, 2], [3, 2]])
    return { colours, beads }
  },
  worst: (n) => ({ colours: n, beads: n }),

  approaches: [
    {
      id: 'paint-and-turn',
      name: 'Paint every cube and turn it',
      time: 'O(c⁶ · b⁸)', space: 'O(1)',
      cost: 'c stands for the colours and b for the beads. With 3 and 2 there are 186,624 paintings, with 10 and 10 already 100 trillion, and each is turned up to 24 times.',
      growth: false,
      idea: [
        'Write a painting as a list of 14 numbers, six for the sides and eight for the beads. Go through all such lists like a counter: the last place counts up, and when it is full, the one before it moves on.',
        'A cube occurs in this list several times, turned in different ways. Count it only once, at the smallest of its lists. So turn each painting in all 24 ways, and count it if no turned one is smaller.',
      ],
      right: 'All lists that belong to the same cube can be turned into each other. Exactly one of them is the smallest, and only for that one no turned list is smaller. So every cube is counted once. The 24 turns come from two moves, a quarter on the table and tipping over, done one after the other until nothing new appears.',
      use: 'To check the quick ways with few colours.',
      views: VIEWS,
      *steps({ colours, beads }) {
        const most = [...Array(6).fill(colours), ...Array(8).fill(beads)], values = Array(14).fill(0)
        const smallest = (v) => TURNS.every((t) => { for (let i = 0; i < 14; i++) if (v[t[i]] !== v[i]) return v[t[i]] > v[i]; return true })
        let count = 0
        yield { at: ['start', 'grow', 'begin'], say: 'Two moves give all 24 turns. Then begin with the cube that has colour 1 and bead 1 everywhere.', vars: { count }, ...painted(values) }
        for (let i = 0; i < 4; i++) {
          const first = smallest(values), ones = values.filter((v) => v).length
          if (first) count++
          const here = painted(values), last = 13 - [...values].reverse().findIndex((v) => v)
          yield { at: ['look', ...(first ? ['count'] : [])], say: i === 0 ? 'However one turns it, it stays the same. So no list is smaller, and it counts.' : first ? `Cube number ${i + 1} in the row: none of its 24 turned lists is smaller. It is new and counts.` : `Cube number ${i + 1} in the row: turned in the right way its list gets smaller. So it was there before and does not count.`, vars: { count }, sides: here.sides, corners: { ...here.corners, tone: ones && last >= 6 ? { [first ? 'good' : 'bad']: range(0, 8).filter((c) => values[c + 6]) } : {} } }
          let place = 13
          while (place >= 0 && values[place] === most[place] - 1) { values[place] = 0; place-- }
          if (place < 0) { yield { at: 'end', say: `That was the last painting. Return ${count}.`, vars: { count }, ...painted(Array(14).fill(0)) }; return count % P }
          values[place]++
        }
        const all = BigInt(colours) ** 6n * BigInt(beads) ** 8n, answer = answerOf({ colours, beads })
        yield { at: 'end', say: `So it goes on through all ${shown(all)} paintings, up to the one with the highest numbers everywhere. ${answer === Number(all) ? '' : `${shown(answer)} is the answer.`}`, ...painted(most.map((m) => m - 1)) }
        return answer
      },
      code: {
        python: `${findTurns.python}
def is_smallest(cube, turns):
    for turn in turns:
        if [cube[place] for place in turn] < cube:
            return False
    return True

def different_cubes(colours, beads):
    turns = all_turns()
    most = [colours] * 6 + [beads] * 8
    cube, count = [0] * 14, 0                    #@ begin
    while True:
        if is_smallest(cube, turns):             #@ look
            count += 1                           #@ count
        place = 13
        while place >= 0 and cube[place] == most[place] - 1:
            cube[place] = 0
            place -= 1
        if place < 0:
            return count % P                     #@ end
        cube[place] += 1
`,
        js: `${findTurns.js}
function isSmallest(cube, turns) {
  for (const turn of turns) {
    let i = 0;
    while (i < 14 && cube[turn[i]] === cube[i]) i++;
    if (i < 14 && cube[turn[i]] < cube[i]) return false;
  }
  return true;
}

function differentCubes(colours, beads) {
  const turns = allTurns();
  const cube = new Array(14).fill(0);            //@ begin
  let count = 0;                                 //@ begin
  while (true) {
    if (isSmallest(cube, turns)) {               //@ look
      count++;                                   //@ count
    }
    let place = 13;
    while (place >= 0 && cube[place] === (place < 6 ? colours : beads) - 1) {
      cube[place] = 0;
      place--;
    }
    if (place < 0) return count % P;             //@ end
    cube[place]++;
  }
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
${findTurns.java}
  static boolean isSmallest(int[] cube, int[][] turns) {
    for (int[] turn : turns) {
      int i = 0;
      while (i < 14 && cube[turn[i]] == cube[i]) i++;
      if (i < 14 && cube[turn[i]] < cube[i]) return false;
    }
    return true;
  }

  static int differentCubes(int colours, int beads) {
    int[][] turns = allTurns().toArray(new int[0][]);
    int[] cube = new int[14];                    //@ begin
    long count = 0;                              //@ begin
    while (true) {
      if (isSmallest(cube, turns)) {             //@ look
        count++;                                 //@ count
      }
      int place = 13;
      while (place >= 0 && cube[place] == (place < 6 ? colours : beads) - 1) {
        cube[place] = 0;
        place--;
      }
      if (place < 0) return (int) (count % P);   //@ end
      cube[place]++;
    }
  }
}
`,
        cpp: `${findTurns.cpp}
bool isSmallest(const vector<int>& cube, const vector<vector<int>>& turns) {
  for (const vector<int>& turn : turns) {
    int i = 0;
    while (i < 14 && cube[turn[i]] == cube[i]) i++;
    if (i < 14 && cube[turn[i]] < cube[i]) return false;
  }
  return true;
}

int differentCubes(int colours, int beads) {
  vector<vector<int>> turns = allTurns();
  vector<int> cube(14, 0);                       //@ begin
  long long count = 0;                           //@ begin
  while (true) {
    if (isSmallest(cube, turns)) {               //@ look
      count++;                                   //@ count
    }
    int place = 13;
    while (place >= 0 && cube[place] == (place < 6 ? colours : beads) - 1) {
      cube[place] = 0;
      place--;
    }
    if (place < 0) return count % P;             //@ end
    cube[place]++;
  }
}
`,
      },
    },
    {
      id: 'loops-of-every-turn',
      name: 'Count the loops of all 24 turns',
      time: 'O(1)', space: 'O(1)',
      cost: '24 turns with 14 places each, and two small powers for each turn. It is the same for two colours and for a billion.',
      idea: [
        'Look at a single turn. It takes the front side to the right, the right one to the back, and after some steps it is at the front again. Such places form a **loop**. A painting looks the same after the turn exactly when each loop has one colour.',
        'So a turn with a loops of sides and b loops of corners leaves `colours` to the power of a times `beads` to the power of b paintings alone. Add this up for all 24 turns and divide by 24.',
      ],
      right: 'Take one cube and say it can look different in g ways. Each of these looks is reached by equally many of the 24 turns, so by 24 / g, and as many turns leave a single look alone. In the sum over all turns this cube is counted g times 24 / g, which is 24, no matter how regular it is. So the sum is 24 times the number of cubes. Kept by 24 times the prime it can be divided by 24 without any loss.',
      use: 'For any body whose moves you can write down: a tile, a prism, a molecule. Only the lists of the moves change.',
      views: { ...VIEWS, kinds: { type: 'grid', look: 'table', label: 'turns with so many loops' } },
      *steps({ colours, beads }) {
        const rows = [], row = (turn) => { const [a, b] = sizes(turn); let i = rows.findIndex((r) => r[1] === a && r[2] === b); if (i < 0) { i = rows.length; rows.push([0, a, b]) } rows[i][0]++; return i }
        const copy = (tone) => table(rows.map((r) => [...r]), tone)
        let total = 0n
        yield { at: 'start', say: 'Begin with the turn that does nothing. Each place is a loop of its own.', vars: { colours, beads }, ...looped(TURNS[0]), ...copy() }
        yield { at: ['grow', 'turns', 'begin'], say: 'Put a quarter on the table or a tip to the front behind every turn that is known. What is new joins the list, until there are 24.', vars: { turns: 24 }, ...looped(SPIN), ...copy() }
        for (const [i, turn] of TURNS.entries()) {
          const at = row(turn), [a, b] = sizes(turn), left = alone([1, a, b], colours, beads)
          total = (total + left) % M
          if (i < 3) yield { at: ['loops', 'add'], say: `${i ? (i === 1 ? 'The quarter on the table' : 'Tipping over') : 'Doing nothing'}: ${times(a, 'loop')} of sides and ${times(b, 'loop')} of beads. It leaves ${up(colours, a)} · ${up(beads, b)} ${i < 2 ? 'paintings' : 'of them'} alone.`, vars: { total: Number(total) }, ...looped(turn), ...copy({ now: [[at, 0]] }) }
        }
        yield { at: ['loops', 'add'], say: 'All others go the same way. Here is the last one of the list. Only five kinds of turns have come up.', vars: { total: Number(total) }, ...looped(TURNS[23]), ...copy({ pair: range(0, rows.length).map((r) => [r, 0]) }) }
        const answer = Number(total) / 24
        yield { at: 'end', say: `The sum leaves ${shown(Number(total))} by 24 · 1,000,003. A 24th of it is ${shown(answer)}, the remainder asked for.`, vars: { total: Number(total) }, ...looped(TURNS[0]), ...copy({ good: range(0, rows.length).map((r) => [r, 0]) }) }
        return answer
      },
      code: {
        python: `${findTurns.python}
def loops(turn, first, last):
    seen, count = set(), 0
    for start in range(first, last):
        if start not in seen:
            count += 1
        place = start
        while place not in seen:
            seen.add(place)
            place = turn[place]
    return count

def different_cubes(colours, beads):
    turns = all_turns()                          #@ turns
    m, total = 24 * P, 0                         #@ begin
    for turn in turns:
        sides = loops(turn, 0, 6)                #@ loops
        corners = loops(turn, 6, 14)             #@ loops
        total += pow(colours, sides, m) * pow(beads, corners, m)   #@ add
        total %= m                               #@ add
    return total // 24                           #@ end
`,
        js: `${findTurns.js}
const M = 24 * P;

function loops(turn, first, last) {
  const seen = new Array(14).fill(false);
  let count = 0;
  for (let start = first; start < last; start++) {
    if (!seen[start]) count++;
    for (let place = start; !seen[place]; place = turn[place]) seen[place] = true;
  }
  return count;
}

function power(base, exponent) {
  let result = 1;
  for (let i = 0; i < exponent; i++) result = result * (base % M) % M;
  return result;
}

function differentCubes(colours, beads) {
  const turns = allTurns();                      //@ turns
  let total = 0;                                 //@ begin
  for (const turn of turns) {
    const sides = loops(turn, 0, 6);             //@ loops
    const corners = loops(turn, 6, 14);          //@ loops
    total += power(colours, sides) * power(beads, corners) % M;   //@ add
    total %= M;                                  //@ add
  }
  return total / 24;                             //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
${findTurns.java}
  static final long M = 24 * P;

  static int loops(int[] turn, int first, int last) {
    boolean[] seen = new boolean[14];
    int count = 0;
    for (int start = first; start < last; start++) {
      if (!seen[start]) count++;
      for (int place = start; !seen[place]; place = turn[place]) seen[place] = true;
    }
    return count;
  }

  static long power(long base, int exponent) {
    long result = 1;
    for (int i = 0; i < exponent; i++) result = result * (base % M) % M;
    return result;
  }

  static int differentCubes(int colours, int beads) {
    List<int[]> turns = allTurns();              //@ turns
    long total = 0;                              //@ begin
    for (int[] turn : turns) {
      int sides = loops(turn, 0, 6);             //@ loops
      int corners = loops(turn, 6, 14);          //@ loops
      total += power(colours, sides) * power(beads, corners) % M;   //@ add
      total %= M;                                //@ add
    }
    return (int) (total / 24);                   //@ end
  }
}
`,
        cpp: `${findTurns.cpp}
const long long M = 24 * P;

int loops(const vector<int>& turn, int first, int last) {
  vector<bool> seen(14, false);
  int count = 0;
  for (int start = first; start < last; start++) {
    if (!seen[start]) count++;
    for (int place = start; !seen[place]; place = turn[place]) seen[place] = true;
  }
  return count;
}

long long power(long long base, int exponent) {
  long long result = 1;
  for (int i = 0; i < exponent; i++) result = result * (base % M) % M;
  return result;
}

int differentCubes(int colours, int beads) {
  vector<vector<int>> turns = allTurns();        //@ turns
  long long total = 0;                           //@ begin
  for (const vector<int>& turn : turns) {
    int sides = loops(turn, 0, 6);               //@ loops
    int corners = loops(turn, 6, 14);            //@ loops
    total += power(colours, sides) * power(beads, corners) % M;   //@ add
    total %= M;                                  //@ add
  }
  return total / 24;                             //@ end
}
`,
      },
    },
    {
      id: 'five-kinds',
      name: 'Sort the turns into five kinds',
      time: 'O(1)', space: 'O(1)',
      cost: 'Five lines with two powers each, and no exponent is above 8. That is about 50 small multiplications.',
      idea: [
        'Every turn goes around an axis through the middle of the cube, and there are only three sorts of axes: through two opposite sides, through two opposite corners, and through the middles of two opposite edges.',
        'Turns of one kind have equally many loops, because they only differ in the axis that is chosen. So look at one of each kind, count its loops, and multiply by how many there are: 1 that does nothing, 6 quarters, 3 halves, 8 thirds around corners, 6 halves around edges.',
      ],
      right: 'Together the five kinds have 1 + 6 + 3 + 8 + 6 = 24 turns. More cannot exist: six sides can lie below, and for each of them four sides can be in front, which fixes the cube. So no turn is missing. The average over all turns is the number of cubes, because a cube with g looks is left alone by 24 / g turns in each of them and so adds 24 to the sum.',
      use: 'For bodies you know well. Write the five kinds down once, and every question about painted cubes is a short sum.',
      views: { ...VIEWS, kinds: { type: 'grid', look: 'table', label: 'each kind and its loops' } },
      *steps({ colours, beads }) {
        const rows = [], words = [
          'Do nothing: all 14 places are loops of their own, so every painting stays as it is.',
          'A quarter around the axis from top to bottom: the four sides around it are one loop, and so are the beads above and those below. 3 axes, 2 directions.',
          'Half a turn around the same axis: now opposite places change, in pairs. Each of the 3 axes has one such turn.',
          'A third around an axis through two corners: these two beads stay, and everything else goes round in threes. 4 axes, 2 directions.',
          'Half a turn around the middles of two opposite edges: each place changes with one other. There are 6 such axes.',
        ]
        let total = 0n
        yield { at: 'begin', say: '6 sides can lie below, and for each one 4 sides can be in front. So a cube has 24 turns, and they come in five kinds.', vars: { colours, beads, total: 0 }, ...looped(TURNS[0]), ...table([]) }
        for (const [i, kind] of KINDS.entries()) {
          total += BigInt(kind[0]) * (alone(kind, colours, beads) % M)
          rows.push(kind)
          yield { at: 'kind', say: words[i], vars: { total: Number(total), turns: kind[0], sides: kind[1], corners: kind[2] }, ...looped(ONE[i]), ...table([...rows], { now: [[i, 0]] }) }
        }
        const answer = Number((total % M) / 24n)
        yield { at: 'end', say: `These were all 24. ${total < M ? `${shown(total)} / 24 is ${shown(answer)}` : `The sum leaves ${shown(total % M)} by 24 · 1,000,003, and a 24th of that is ${shown(answer)}`}. Return it.`, vars: { total: Number(total) }, ...looped(TURNS[0]), ...table([...rows], { good: range(0, 5).map((r) => [r, 0]) }) }
        return answer
      },
      code: {
        python: `
P = 1000003
# turns of this kind, loops of sides, loops of corners
KINDS = [(1, 6, 8), (6, 3, 2), (3, 4, 4), (8, 2, 4), (6, 3, 4)]

def different_cubes(colours, beads):
    m, total = 24 * P, 0                         #@ begin
    for turns, sides, corners in KINDS:
        alone = pow(colours, sides, m) * pow(beads, corners, m) % m   #@ kind
        total += turns * alone                   #@ kind
    return total % m // 24                       #@ end
`,
        js: `
const P = 1000003, M = 24 * P;
// turns of this kind, loops of sides, loops of corners
const KINDS = [[1, 6, 8], [6, 3, 2], [3, 4, 4], [8, 2, 4], [6, 3, 4]];

function power(base, exponent) {
  let result = 1;
  for (let i = 0; i < exponent; i++) result = result * (base % M) % M;
  return result;
}

function differentCubes(colours, beads) {
  let total = 0;                                 //@ begin
  for (const [turns, sides, corners] of KINDS) {
    const alone = power(colours, sides) * power(beads, corners) % M;   //@ kind
    total += turns * alone;                      //@ kind
  }
  return total % M / 24;                         //@ end
}
`,
        java: `
class Solution {
  static final long P = 1000003, M = 24 * P;
  // turns of this kind, loops of sides, loops of corners
  static final int[][] KINDS = {{1, 6, 8}, {6, 3, 2}, {3, 4, 4}, {8, 2, 4}, {6, 3, 4}};

  static long power(long base, int exponent) {
    long result = 1;
    for (int i = 0; i < exponent; i++) result = result * (base % M) % M;
    return result;
  }

  static int differentCubes(int colours, int beads) {
    long total = 0;                              //@ begin
    for (int[] kind : KINDS) {
      int turns = kind[0], sides = kind[1], corners = kind[2];   //@ kind
      long alone = power(colours, sides) * power(beads, corners) % M;   //@ kind
      total += turns * alone;                    //@ kind
    }
    return (int) (total % M / 24);               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long P = 1000003, M = 24 * P;
// turns of this kind, loops of sides, loops of corners
const vector<vector<int>> KINDS = {{1, 6, 8}, {6, 3, 2}, {3, 4, 4}, {8, 2, 4}, {6, 3, 4}};

long long power(long long base, int exponent) {
  long long result = 1;
  for (int i = 0; i < exponent; i++) result = result * (base % M) % M;
  return result;
}

int differentCubes(int colours, int beads) {
  long long total = 0;                           //@ begin
  for (const vector<int>& kind : KINDS) {
    int turns = kind[0], sides = kind[1], corners = kind[2];   //@ kind
    long long alone = power(colours, sides) * power(beads, corners) % M;   //@ kind
    total += turns * alone;                      //@ kind
  }
  return total % M / 24;                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Divides all paintings by 24',
      js: `
function differentCubes(colours, beads) {
  const all = BigInt(colours) ** 6n * BigInt(beads) ** 8n;
  const rounded = (all + 23n) / 24n;
  return Number(rounded % 1000003n);
}
`,
    },
    {
      name: 'Multiplies the two counts',
      js: `
function differentCubes(colours, beads) {
  const c = BigInt(colours), b = BigInt(beads);
  const sides = (c ** 6n + 3n * c ** 4n + 12n * c ** 3n + 8n * c ** 2n) / 24n;
  const corners = (b ** 8n + 17n * b ** 4n + 6n * b ** 2n) / 24n;
  return Number(sides * corners % 1000003n);
}
`,
    },
    { name: 'Forgets to do nothing', js: quick({ kinds: KINDS.slice(1), all: 23, end: 'Math.floor(total % M / 23)' }) },
    { name: 'Takes mirror images for the same', js: quick({ kinds: [[1, 6, 8], [3, 5, 4], [6, 4, 6], [3, 4, 4], [7, 3, 4], [6, 3, 2], [8, 2, 4], [6, 2, 2], [8, 1, 2]], all: 48, end: 'total % M / 48' }) },
    { name: 'Forgets the axes through the edges', js: quick({ kinds: KINDS.slice(0, 4), all: 18, end: 'Math.floor(total % M / 18)' }) },
    { name: 'Turns each corner axis only once', js: quick({ kinds: KINDS.map(([n, a, b]) => [n === 8 ? 4 : n, a, b]), all: 20, end: 'Math.floor(total % M / 20)' }) },
    { name: 'Divides what is left by 24', js: quick({ m: 'P', end: 'Math.floor(total % P / 24)' }) },
  ],
  mistakes: [
    { title: 'Dividing by 24 at once', text: 'A cube in one colour looks the same after every turn. It has one look and not 24, so it gets lost when everything is divided by 24.', wrong: 'Divides all paintings by 24', shows: { colours: 3, beads: 1 } },
    { title: 'Counting sides and beads apart', text: 'With 2 and 2 there are 10 ways to paint the sides and 23 for the beads. But sides and beads of two cubes can be equal, each by itself, and still sit differently to each other.', wrong: 'Multiplies the two counts', shows: { colours: 2, beads: 3 } },
    { title: 'Leaving out the turn that does nothing', text: 'It is a turn as well, and the one that leaves the most paintings alone. Without it the sum is far too small, and 23 does not divide it either.', wrong: 'Forgets to do nothing', shows: { colours: 1, beads: 3 } },
    { title: 'Turning left shoes into right ones', text: 'A mirror does what no hand can do. With 48 moves in place of 24 you count cubes as equal that differ like two shoes of a pair.', wrong: 'Takes mirror images for the same', shows: { colours: 3, beads: 1 } },
    { title: 'Missing some of the axes', text: 'The axes through the edges are often forgotten, because nobody turns a cube around them on a table. Count what you have: 1, 6, 3, 8 and 6 have to make 24.', wrong: 'Forgets the axes through the edges', shows: { colours: 4, beads: 1 } },
    { title: 'Dividing a remainder', text: 'The sum is a multiple of 24, but what it leaves by 1,000,003 is not. Keep the sum by 24 · 1,000,003 and divide then, or multiply by the number that is the inverse of 24 for this prime.', wrong: 'Divides what is left by 24', shows: { colours: 4, beads: 4 } },
  ],
  questions: [
    { q: 'How large do the numbers get on the way?', a: 'A billion to the power of 6 has 55 digits. Take the remainder by 24 · 1,000,003 after every multiplication. Two such remainders have a product below 2⁵³, so even JavaScript gets along with plain numbers.' },
    { q: 'How many cubes are there if each side needs a colour of its own?', a: 'With six colours there are 720 ways to paint them, and no turn except doing nothing leaves one of them alone. So here the division is right: 720 / 24 is 30.' },
    { q: 'Why does a cube have 24 turns and not more?', a: 'Choose the side that lies below, in 6 ways, and then the side in front, in 4 ways. After that nothing can move. Mirror images would double the number to 48.' },
    { q: 'What changes if the edges are painted as well?', a: 'Each turn also has loops among the 12 edges: 12 for doing nothing, 3 for a quarter, 6 for half a turn, 4 for a third, and 7 for a half around the edges. Put the power for them into each line of the sum.' },
    { q: 'Does this also work for other bodies?', a: 'Yes. A tetrahedron has 12 turns, a brick with three different lengths only 4. Find the turns, count their loops, take the average.' },
    { q: 'Who found this rule?', a: 'It is named after Burnside, but Cauchy and Frobenius had it before him. Pólya extended it in 1937, so that one can ask for a given number of places in each colour, and used it to count chemical compounds.' },
  ],
  related: ['ways-to-hang-ornaments-on-a-ring', 'inverse-for-dividing-with-remainders', 'numbers-divisible-by-one-of-a-list'],
}
