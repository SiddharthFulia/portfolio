const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}${one.endsWith('push') ? 'es' : 's'}`)
const WAYS = ['up', 'right', 'down', 'left']
// Up, right, down and left of each cell, or -1. Cells are numbered row by row.
function around(plan) {
  const rows = plan.length, cols = plan[0].length, near = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) near.push([[-1, 0], [0, 1], [1, 0], [0, -1]].map(([dr, dc]) => { const y = r + dr, x = c + dc; return y >= 0 && y < rows && x >= 0 && x < cols && plan[y][x] !== '#' ? y * cols + x : -1 }))
  return near
}
const walk = (near, you, crate) => { const seen = new Set([you]); for (const x of seen) for (const y of near[x]) if (y >= 0 && y !== crate) seen.add(y); return seen }
const scatter = (r, rows, cols, walls) => {
  const cells = Array.from({ length: rows * cols }, () => (r.chance(walls) ? '#' : '.')), places = r.shuffle(range(0, rows * cols))
  ;[...'YCG'].forEach((s, i) => { cells[places[i]] = s })
  return range(0, rows).map((y) => cells.slice(y * cols, y * cols + cols).join(''))
}
const hall = (n, at) => range(0, n).map((r) => range(0, n).map((c) => at[`${r},${c}`] ?? '.').join(''))

const NEAR = `
function around(plan) {
  const rows = plan.length, cols = plan[0].length, near = [], open = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && plan[r][c] !== '#';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    near.push([[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].map(([y, x]) => (open(y, x) ? y * cols + x : -1)));
  return near;
}
`
// The best way with one line changed, for the wrong answers
const changed = ({ free = 'y !== crate', ask = '!cells.has(behind)', key = 'to * 4 + d', more = '' }) => `${NEAR}
function fewestPushes(plan) {
  const near = around(plan), text = plan.join(''), goal = text.indexOf('G'), known = new Set();
  const waiting = [[text.indexOf('C'), text.indexOf('Y'), 0]];
  for (const [crate, you, pushes] of waiting) {
    if (crate === goal) return pushes;
    const cells = new Set([you]);
    for (const x of cells) for (const y of near[x]) if (y >= 0 && ${free}) cells.add(y);
    for (let d = 0; d < 4; d++) {
      const to = near[crate][d], behind = near[crate][(d + 2) % 4];
      ${more}
      if (to < 0 || ${ask} || known.has(${key})) continue;
      known.add(${key});
      waiting.push([to, crate, pushes + 1]);
    }
  }
  return -1;
}
`
// One queue for walking and pushing alike, for the wrong answers
const mixed = (cost) => `${NEAR}
function fewestPushes(plan) {
  const near = around(plan), text = plan.join(''), goal = text.indexOf('G');
  const first = text.indexOf('Y') * 400 + text.indexOf('C'), count = new Map([[first, 0]]);
  for (const [state, pushes] of count) {
    const you = Math.floor(state / 400), crate = state % 400;
    if (crate === goal) return pushes;
    for (let d = 0; d < 4; d++) {
      const to = near[you][d], box = to === crate ? near[crate][d] : crate;
      if (to < 0 || box < 0 || count.has(to * 400 + box)) continue;
      count.set(to * 400 + box, pushes + ${cost});
    }
  }
  return -1;
}
`

export default {
  rank: 15019,
  title: 'Push a crate to its place',
  known: ['0-1 breadth-first search', 'breadth-first search over states'],
  also: ['sokoban with one box', 'minimum pushes to move a box', 'warehouse keeper puzzle'],
  level: 'very hard',
  sections: ['matrices', 'shortest-paths'],
  parts: { 'graph-search': 'states-as-points', matrices: 'paths-and-distances', 'shortest-paths': 'extra-rules' },
  tags: ['breadth-first search', 'matrix', 'graph', 'shortest path', 'queue'],
  topics: ['graph-traversal', 'queues', 'graphs'],
  about: 'A heavy crate stands in a store and can only be pushed, never pulled. How few pushes bring it to its place?',

  task: [
    'The rows in `plan` show a store from above: `#` is a wall and `.` is free floor. You stand at `Y`, a heavy crate stands at `C`, and its place is at `G`. All three are on free floor, and around the plan there are walls.',
    'In one step you go up, down, left or right to a free cell. If the crate stands there, you push it: it slides one cell further in the same direction, and you take its old cell. This works only if the cell beyond it is free. You cannot climb over the crate, and you cannot pull it.',
    'Walking costs nothing, but every push is hard work. Return the fewest pushes after which the crate stands on its place, or -1 if it can never get there.',
  ],
  call: {
    name: 'fewestPushes',
    takes: { plan: { type: 'string[]', label: 'Rows of the store', least: 1, upTo: 20, most: 6 } },
    gives: 'int',
    valid({ plan }) {
      const text = plan.join('')
      if (!plan[0].length || plan.some((row) => row.length !== plan[0].length)) return 'Store: all rows need the same number of cells, at least one.'
      if (plan[0].length > 20) return 'Store: at most 20 cells in a row.'
      if (/[^#.YCG]/.test(text)) return 'Store: use # for a wall, . for floor, and Y, C and G.'
      for (const s of 'YCG') if (text.split(s).length !== 2) return `Store: ${s} has to be there exactly once.`
    },
  },
  examples: [
    { in: { plan: ['###GY.', '....C.', '....#.'] }, out: 4, why: 'Walk round and push to the left twice. Now there is room to get to the left side of the crate. Push it to the right once, walk below it, and push it up.' },
    { in: { plan: ['C..', '.Y.', '..G'] }, out: -1, why: 'The crate stands in a corner. To push it to the right you would have to stand left of it, and there is a wall.' },
    { in: { plan: ['Y....', '.###.', '..GC.'] }, out: 1, why: 'It is a long way round to the right side of the crate. But walking does not count, so the answer is a single push.' },
  ],
  limits: [
    { is: '1 to 20 rows and 1 to 20 columns', met: ({ plan }) => plan.length === 20 && plan[0].length === 20, so: 'That is up to 400 cells for you and as many for the crate. All pairs together are 160,000, and this can be searched.' },
    { is: 'You, the crate and its place are three different cells' },
  ],
  hints: [
    'Is it enough to know where the crate stands? Think of a crate in a passage, once with you on its left and once on its right.',
    'A state is the crate together with your place. Some steps between states are free, others cost a push. Which states should be looked at first?',
    'Between two pushes only one thing matters: to which sides of the crate can you walk? After a push you always stand right behind it. So how many different states can there be for each cell of the crate?',
  ],
  asks: {
    views: { store: { type: 'grid', look: 'map', label: 'Y is you, C the crate, G its place' } },
    *steps({ plan }) {
      const draw = (say, you, crate, tone = {}, arrows = []) => ({ say, store: { rows: plan.map((row, r) => [...row].map((s, c) => (r === you[0] && c === you[1] ? 'Y' : r === crate[0] && c === crate[1] ? 'C' : 'YC'.includes(s) ? '.' : s))), tone, arrows } })
      yield draw('The crate C has to get to G. It can only be pushed, by walking against it.', [0, 4], [1, 4], { now: [[1, 4]], good: [[0, 3]] })
      yield draw('It cannot be pushed down, as there is a wall below. But you can walk round to its right side.', [1, 5], [1, 4], { now: [[1, 4]], pair: [[1, 5]], bad: [[2, 4]], good: [[0, 3]] })
      yield draw('One push to the left: the crate slides one cell, and you take its old cell. Now it stands below G.', [1, 4], [1, 3], { now: [[1, 3]], good: [[0, 3]] }, [[[1, 4], [1, 3]]])
      yield draw('To push it up you must stand below it. But the way there leads through the crate itself.', [1, 4], [1, 3], { now: [[1, 3]], bad: [[2, 3]], good: [[0, 3]] })
      yield draw('So push it once more to the left. That makes room, and you can walk round it on the lower side.', [1, 3], [1, 2], { now: [[1, 2]], kept: [[2, 3], [2, 2], [2, 1], [1, 1]], good: [[0, 3]] }, [[[1, 3], [1, 2]]])
      yield draw('From the left push it back to the right, the third push.', [1, 2], [1, 3], { now: [[1, 3]], good: [[0, 3]] }, [[[1, 2], [1, 3]]])
      yield draw('Now you can walk below it and push it up onto its place. That was the fourth push, so the answer is 4.', [1, 3], [0, 3], { good: [[0, 3]] }, [[[1, 3], [0, 3]]])
    },
  },
  hidden: [
    { name: 'One row', in: { plan: ['YCG'] }, breaks: 'Assuming that there is a row above and below. Here every cell lies at the edge, and a single push does it.' },
    { name: 'One column, from below', in: { plan: ['G', 'C', 'Y'] }, breaks: 'Mixing up rows and columns. The plan is three cells high and one wide, and the crate goes up.' },
    { name: 'You stand on the wrong side', in: { plan: ['CYG.'] }, breaks: 'Pulling the crate along. Two steps to the right with the crate behind you would do it, but you can only push.', catches: ['Pulls the crate as well'] },
    { name: 'A wall behind the crate', in: { plan: ['Y..', '#CG'] }, breaks: 'Looking only at the cell in front of the crate. To push it to the right you would have to stand inside the wall.', catches: ['Forgets that somebody has to push'] },
    { name: 'The right side is in the next room', in: { plan: ['Y#...', '.#.CG'] }, breaks: 'Checking only that the cell behind the crate is free. It is, but the wall keeps you from ever getting there.', catches: ['Asks only whether the cell behind is free'] },
    { name: 'The crate is the plug', in: { plan: ['...#Y', '...CG'] }, breaks: 'Walking through the crate. Its place is right beside it, but you stand there too, and it closes the only gap. Five pushes are needed, not one.', catches: ['Walks through the crate', 'Remembers only the cell of the crate'] },
    { name: 'Push it away and bring it back', in: { plan: ['.#.Y.', '..#..', '...#.', '...CG'] }, breaks: 'Seeing each cell of the crate once only. It goes two cells to the left and comes back over the same ones, now with you behind it.', catches: ['Remembers only the cell of the crate'] },
    { name: 'The long way saves pushes', in: { plan: ['...G.', '...CY', '...##'] }, breaks: 'Searching for the fewest steps and counting the pushes on that way. That gives 5, but with more walking 3 are enough.', catches: ['Counts the pushes on the shortest walk', 'Counts the steps too'] },
    { name: 'Its place is right below it', in: { plan: ['..Y#.', '...C.', '...G.', '.....'] }, breaks: 'Believing the first arrival in an ordinary queue. The shortest walk takes 5 pushes, a longer one only 3.', catches: ['Counts the pushes on the shortest walk'] },
    { name: 'Largest size, by chance', size: 20, make: 'random', breaks: 'Searching with steps and pushes of the same price. Between two pushes there are long walks here.', catches: ['Counts the steps too'] },
    { name: 'Largest size, a roof over the crate', size: 20, make: (r, n, y = Math.max(0, n - 12), x = Math.max(1, n - 12)) => ({ plan: hall(n, { [`${y},${x}`]: 'Y', [`${y},${x + 1}`]: '#', [`${y},${x + 2}`]: '#', [`${y},${x + 3}`]: '#', [`${y + 1},${x + 1}`]: 'C', [`${y + 4},${x + 1}`]: 'G' }) }), want: () => 5, breaks: 'Searching for the shortest walk. It takes 11 pushes here, and with a longer walk 5 are enough.', catches: ['Counts the pushes on the shortest walk'] },
    { name: 'Largest size, the crate in the door', size: 20, make: (r, n, wall = Math.max(3, n >> 1), door = Math.min(7, n - 2)) => ({ plan: range(0, n).map((y) => range(0, n).map((x) => (y === door && x === wall ? 'C' : x === wall ? '#' : y === 2 && x === n - 1 ? 'Y' : y === door && x === wall + Math.max(1, n >> 2) ? 'G' : '.')).join('')) }), want: ({ plan }) => 4 + Math.max(1, plan.length >> 2), breaks: 'Walking through the crate, which closes the only door. It has to go two cells out of the way first, and then back through the door.', catches: ['Walks through the crate', 'Remembers only the cell of the crate'] },
    { name: 'Largest size, an empty hall', size: 20, make: (r, n) => ({ plan: hall(n, { '0,0': 'Y', '1,1': 'C', [`${n - 1},${n - 1}`]: 'G' }) }), want: ({ plan }) => 2 * (plan.length - 2), breaks: 'Trying one way after the other. In an empty hall the crate has billions of shortest ways to the opposite corner.', catches: ['Counts the steps too'] },
    { name: 'Largest size, stuck at the edge', size: 20, make: (r, n) => ({ plan: hall(n, { '0,0': 'Y', [`${n - 1},${n >> 2}`]: 'C', [`3,${n >> 1}`]: 'G' }) }), want: () => -1, breaks: 'Forgetting that you have to stand somewhere. The crate lies in the last row, and below it there is no floor to push from.', catches: ['Forgets that somebody has to push'] },
    {
      name: 'Largest size, five rooms in a row', size: 20,
      make: (r, size, n = Math.max(8, size - (size % 4))) => ({ plan: range(0, n).map((y) => range(0, n).map((x) => (y === 0 && x === 0 ? 'Y' : y === 2 && x === 2 ? 'C' : y === 2 && x === n - 2 ? 'G' : x % 4 === 0 && x > 0 && x < n - 1 && y !== (x % 8 ? n - 3 : 2) ? '#' : '.')).join('')) }),
      want: ({ plan: { length: n } }) => n - 4 + (n - 5) * 2 * (n >> 3),
      breaks: 'Expecting a small answer. The crate goes through four doors, at the bottom and at the top in turn, and that takes 76 pushes.', catches: ['Counts the steps too'],
    },
  ],
  random(r, n) {
    if (n) return { plan: scatter(r, n, n, 0.2) }
    const rows = r.int(1, 5)
    return { plan: scatter(r, rows, r.int(rows > 2 ? 2 : rows > 1 ? 3 : 4, 6), r.chance(0.3) ? 0 : 0.18) }
  },

  approaches: [
    {
      id: 'every-pair-of-cells',
      name: 'Your cell and the crate’s, free steps first',
      time: 'O((r · c)²)', space: 'O((r · c)²)',
      growth: false,
      cost: 'For r · c = 400 cells there are 160,000 pairs with four steps each, so about 640,000 looks. Every pair needs an entry in the table.',
      idea: [
        'Two things can change: your cell and the cell of the crate. Each pair of them is a **state**, and the store becomes a network in which one step leads from state to state.',
        'A step onto free floor costs nothing, a push costs 1. So states cannot be taken in the order in which they were found. Put a state that was reached for free at the **front** of the queue and one behind a push at the **end**.',
        'Then the states come out sorted by their pushes. The first one with the crate on its place has the answer.',
      ],
      right: 'The queue never holds more than two different numbers of pushes, the smaller ones in front: a free step adds the same number at the front, and a push adds one more at the end. So whenever a state is taken, no cheaper way to it is still waiting. This is the same as always going on from the nearest point, for lengths 0 and 1.',
      use: 'When you want the steps to matter as well, or as a first version that is hard to get wrong.',
      views: { store: { type: 'grid', look: 'map', label: 'where crate and you can be by now' }, states: { type: 'row', label: 'states, by number of pushes' } },
      *steps({ plan }) {
        const near = around(plan), text = plan.join(''), cols = plan[0].length, goal = text.indexOf('G'), cell = (x) => [Math.floor(x / cols), x % cols], tell = (x) => `(${cell(x).join(', ')})`
        const first = [text.indexOf('Y'), text.indexOf('C')], seen = new Set([String(first)]), sizes = []
        const draw = (at, say, vars, level = [], done = false) => {
          const crates = new Set(level.map(([, c]) => c)), yours = new Set(level.map(([y]) => y))
          return { at, say, vars, store: { left: range(0, plan.length), top: range(0, cols), rows: plan.map((row, r) => [...row].map((s, c) => (crates.has(r * cols + c) ? 'C' : 'C'.includes(s) ? '.' : s === 'Y' && !level.some(([y]) => y === r * cols + c) ? '.' : s))), tone: { now: done ? [] : [...crates].map(cell), kept: [...yours].filter((y) => !crates.has(y) && y !== goal).map(cell), good: [cell(goal)] } }, states: { cells: sizes.length ? [...sizes] : [0], tone: sizes.length ? { now: [sizes.length - 1] } : {} } }
        }
        yield draw('begin', `Cells are (row, column), counted from 0. The first state: you at ${tell(first[0])}, the crate at ${tell(first[1])}, and no push so far.`, { pushes: 0 }, [first])
        let level = [first]
        for (let pushes = 0; level.length; pushes++) {
          const later = []
          let free = false, hit = false
          for (const [you, crate] of level) {
            if (crate === goal) { hit = true; break }
            for (let d = 0; d < 4; d++) {
              const to = near[you][d], box = to === crate ? near[crate][d] : crate
              if (to < 0 || box < 0 || seen.has(String([to, box]))) continue
              if (box === crate) { seen.add(String([to, box])); level.push([to, box]); free = true } else later.push([to, box])
            }
          }
          // A state that a push has found may be reached for free from another one of the next level
          const next = later.filter((s) => { const k = String(s); if (seen.has(k)) return false; seen.add(k); return true }), crates = [...new Set(level.map(([, c]) => c))]
          if (hit) { yield draw(['take', 'done'], `After ${some(pushes, 'push')} a state comes out with the crate at ${tell(goal)}, its place. All cheaper states are done, so this is the answer.`, { pushes }, level.filter(([, c]) => c === goal), true); return pushes }
          sizes.push(level.length)
          yield draw(['take', ...(free ? ['walk'] : []), ...(next.length ? ['push'] : [])], `${pushes ? `With ${some(pushes, 'push')}` : 'Without a push'} the crate can be at ${crates.length > 6 ? `${crates.length} cells` : list(crates.map(tell))}. Together with your cells that makes ${some(level.length, pushes ? 'new state' : 'state')}.${next.length ? '' : ' None leads further.'}`, { pushes }, level)
          level = next
        }
        yield draw('end', 'The queue is empty, and the crate was never on its place. The answer is −1.', {}, [])
        return -1
      },
      code: {
        python: `
from collections import deque

def neighbours(plan):
    rows, cols, near = len(plan), len(plan[0]), []
    for r in range(rows):
        for c in range(cols):
            row = []
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                free = 0 <= y < rows and 0 <= x < cols and plan[y][x] != '#'
                row.append(y * cols + x if free else -1)
            near.append(row)
    return near

def fewest_pushes(plan):
    near, text = neighbours(plan), ''.join(plan)
    size, goal = len(text), text.index('G')
    first = text.index('Y') * size + text.index('C')
    pushes = [-1] * (size * size)
    pushes[first] = 0                                #@ begin
    waiting = deque([first])                         #@ begin
    while waiting:
        state = waiting.popleft()                    #@ take
        you, crate = divmod(state, size)             #@ take
        if crate == goal:
            return pushes[state]                     #@ done
        for d in range(4):
            to, box = near[you][d], crate
            if to == crate:
                box = near[crate][d]
            if to < 0 or box < 0:
                continue
            new, cost = to * size + box, pushes[state] + (box != crate)
            if pushes[new] < 0 or cost < pushes[new]:
                pushes[new] = cost
                if box == crate:
                    waiting.appendleft(new)          #@ walk
                else:
                    waiting.append(new)              #@ push
    return -1                                        #@ end
`,
        js: `
function neighbours(plan) {
  const rows = plan.length, cols = plan[0].length, near = [];
  const free = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && plan[r][c] !== '#';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const around = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]];
      near.push(around.map(([y, x]) => (free(y, x) ? y * cols + x : -1)));
    }
  }
  return near;
}

function fewestPushes(plan) {
  const near = neighbours(plan), text = plan.join('');
  const size = text.length, goal = text.indexOf('G');
  const first = text.indexOf('Y') * size + text.indexOf('C');
  const pushes = new Int32Array(size * size).fill(-1);
  pushes[first] = 0;                                         //@ begin
  let now = [first], later = [];                             //@ begin
  while (now.length > 0 || later.length > 0) {
    if (now.length === 0) [now, later] = [later, now];
    const state = now.pop();                                 //@ take
    const you = Math.floor(state / size), crate = state % size;    //@ take
    if (crate === goal) return pushes[state];                //@ done
    for (let d = 0; d < 4; d++) {
      const to = near[you][d], box = to === crate ? near[crate][d] : crate;
      if (to < 0 || box < 0) continue;
      const next = to * size + box, cost = pushes[state] + (box === crate ? 0 : 1);
      if (pushes[next] >= 0 && pushes[next] <= cost) continue;
      pushes[next] = cost;
      if (box === crate) now.push(next);                     //@ walk
      else later.push(next);                                 //@ push
    }
  }
  return -1;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] neighbours(String[] plan) {
    int rows = plan.length, cols = plan[0].length();
    int[][] near = new int[rows * cols][4], turn = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    for (int cell = 0; cell < rows * cols; cell++) {
      for (int d = 0; d < 4; d++) {
        int r = cell / cols + turn[d][0], c = cell % cols + turn[d][1];
        boolean free = r >= 0 && r < rows && c >= 0 && c < cols && plan[r].charAt(c) != '#';
        near[cell][d] = free ? r * cols + c : -1;
      }
    }
    return near;
  }

  static int fewestPushes(String[] plan) {
    int[][] near = neighbours(plan);
    String text = String.join("", plan);
    int size = text.length(), goal = text.indexOf('G');
    int first = text.indexOf('Y') * size + text.indexOf('C');
    int[] pushes = new int[size * size];
    Arrays.fill(pushes, -1);
    pushes[first] = 0;                                       //@ begin
    Deque<Integer> waiting = new ArrayDeque<>(List.of(first));    //@ begin
    while (!waiting.isEmpty()) {
      int state = waiting.poll();                            //@ take
      int you = state / size, crate = state % size;          //@ take
      if (crate == goal) return pushes[state];               //@ done
      for (int d = 0; d < 4; d++) {
        int to = near[you][d], box = to == crate ? near[crate][d] : crate;
        if (to < 0 || box < 0) continue;
        int next = to * size + box, cost = pushes[state] + (box == crate ? 0 : 1);
        if (pushes[next] >= 0 && pushes[next] <= cost) continue;
        pushes[next] = cost;
        if (box == crate) waiting.addFirst(next);            //@ walk
        else waiting.addLast(next);                          //@ push
      }
    }
    return -1;                                               //@ end
  }
}
`,
        cpp: `
#include <array>
#include <deque>
#include <string>
#include <vector>
using namespace std;

vector<array<int, 4>> neighbours(const vector<string>& plan) {
  const int rows = plan.size(), cols = plan[0].size();
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  vector<array<int, 4>> near(rows * cols);
  for (int cell = 0; cell < rows * cols; cell++) {
    for (int d = 0; d < 4; d++) {
      int r = cell / cols + down[d], c = cell % cols + right[d];
      bool free = r >= 0 && r < rows && c >= 0 && c < cols && plan[r][c] != '#';
      near[cell][d] = free ? r * cols + c : -1;
    }
  }
  return near;
}

int fewestPushes(const vector<string>& plan) {
  auto near = neighbours(plan);
  string text;
  for (const string& row : plan) text += row;
  const int size = text.size(), goal = text.find('G');
  const int first = (int)text.find('Y') * size + (int)text.find('C');
  vector<int> pushes(size * size, -1);
  pushes[first] = 0;                                         //@ begin
  deque<int> waiting = {first};                              //@ begin
  while (!waiting.empty()) {
    const int state = waiting.front();                       //@ take
    waiting.pop_front();                                     //@ take
    const int you = state / size, crate = state % size;      //@ take
    if (crate == goal) return pushes[state];                 //@ done
    for (int d = 0; d < 4; d++) {
      int to = near[you][d], box = to == crate ? near[crate][d] : crate;
      if (to < 0 || box < 0) continue;
      int next = to * size + box, cost = pushes[state] + (box == crate ? 0 : 1);
      if (pushes[next] >= 0 && pushes[next] <= cost) continue;
      pushes[next] = cost;
      if (box == crate) waiting.push_front(next);            //@ walk
      else waiting.push_back(next);                          //@ push
    }
  }
  return -1;                                                 //@ end
}
`,
      },
    },
    {
      id: 'crate-and-last-push',
      name: 'The crate and the side you stand on',
      time: 'O((r · c)²)', space: 'O(r · c)',
      growth: false,
      cost: 'At most four states for each of the 400 cells, and for each of them one walk through the store: 1,600 times 400 cells. The time grows in the same way as with all pairs, but 1,600 entries take the place of 160,000.',
      idea: [
        'As walking is free, all cells that you can reach without a push are as good as one. What counts is only to which **sides of the crate** you can get.',
        'After a push you always stand on the cell that the crate has just left. So the cell of the crate and the direction of the last push say everything about a state.',
        'Take the states from an ordinary queue. For each one walk through the store, with the crate as an obstacle, and mark the cells you reach. For each of the four directions: if you reach the cell behind the crate and the one in front of it is free, push. That gives a state with one push more, unless crate cell and direction are known already.',
      ],
      right: 'From all cells that are connected without the crate the same pushes are possible, so it does no harm to treat them as one. Now every step between states costs exactly one push, and an ordinary queue hands the states out in the order of their pushes. The first state with the crate on its place has the fewest.',
      use: 'When some moves are free and others are not: let a search inside the search collect the free ones.',
      views: { store: { type: 'grid', look: 'map', label: 'violet: cells you can walk to' }, waiting: { type: 'queue', label: 'next in the queue: crate, last push' } },
      *steps({ plan }) {
        const near = around(plan), text = plan.join(''), cols = plan[0].length, goal = text.indexOf('G'), cell = (x) => [Math.floor(x / cols), x % cols], tell = (x) => `(${cell(x).join(', ')})`
        const waiting = [[text.indexOf('C'), text.indexOf('Y'), 0, '']], known = new Set(), name = ([crate, , , way]) => `${cell(crate).join(',')}${way ? ` ${way}` : ''}`
        const draw = (at, say, i, tone, arrows = []) => {
          const [crate, you, pushes] = waiting[i] ?? []
          return { at, say, vars: pushes === undefined ? {} : { pushes }, store: { left: range(0, plan.length), top: range(0, cols), rows: plan.map((row, r) => [...row].map((s, c) => (r * cols + c === crate ? 'C' : r * cols + c === you ? 'Y' : 'YC'.includes(s) ? (crate === undefined ? s : '.') : s))), tone: Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, xs.map(cell)])), arrows: arrows.map((a) => a.map(cell)) }, waiting: { cells: [...waiting.slice(i + 1, i + 4).map(name), ...(waiting.length > i + 4 ? [`+${waiting.length - i - 4}`] : [])] } }
        }
        for (let i = 0; i < waiting.length; i++) {
          const [crate, you, pushes, way] = waiting[i]
          if (crate === goal) { yield draw(['take', 'done'], `The crate stands on its place at ${tell(goal)}. It took ${some(pushes, 'push')}, and all states with fewer were looked at before.`, i, { good: [goal] }); return pushes }
          const cells = walk(near, you, crate), fresh = [], old = []
          for (let d = 0; d < 4; d++) {
            const to = near[crate][d], behind = near[crate][(d + 2) % 4]
            if (to < 0 || behind < 0 || !cells.has(behind)) continue
            if (known.has(to * 4 + d)) { old.push(d); continue }
            known.add(to * 4 + d)
            waiting.push([to, crate, pushes + 1, WAYS[d]])
            fresh.push(d)
          }
          const begin = way ? `The crate was pushed ${way} to ${tell(crate)}.` : `Cells are (row, column), counted from 0. The crate stands at ${tell(crate)}.`
          const can = fresh.length ? `You can walk behind it and push it ${fresh.map((d) => WAYS[d]).join(' or ')}.` : old.length ? `You could push it ${old.map((d) => WAYS[d]).join(' or ')}, but these states are known.` : 'You reach no side from which it can be pushed.'
          yield draw(['take', 'walk', ...(fresh.length ? ['push'] : [])], `${begin} ${can}`, i, { now: [crate], kept: [...cells].filter((x) => x !== goal), good: [goal] }, fresh.map((d) => [crate, near[crate][d]]))
        }
        yield draw('end', 'No state is waiting any more, and the crate was never on its place. The answer is −1.', waiting.length, {})
        return -1
      },
      code: {
        python: `
def neighbours(plan):
    rows, cols, near = len(plan), len(plan[0]), []
    for r in range(rows):
        for c in range(cols):
            row = []
            for y, x in (r - 1, c), (r, c + 1), (r + 1, c), (r, c - 1):
                free = 0 <= y < rows and 0 <= x < cols and plan[y][x] != '#'
                row.append(y * cols + x if free else -1)
            near.append(row)
    return near

def fewest_pushes(plan):
    near, text = neighbours(plan), ''.join(plan)

    def reached(you, crate):
        seen, cells = {you}, [you]
        for x in cells:
            for y in near[x]:
                if y >= 0 and y != crate and y not in seen:
                    seen.add(y)
                    cells.append(y)
        return seen

    known = set()
    waiting = [(text.index('C'), text.index('Y'), 0)]
    for crate, you, pushes in waiting:                   #@ take
        if crate == text.index('G'):
            return pushes                                #@ done
        cells = reached(you, crate)                      #@ walk
        for d in range(4):
            to, behind = near[crate][d], near[crate][(d + 2) % 4]
            if to >= 0 and behind in cells and (to, d) not in known:
                known.add((to, d))                       #@ push
                waiting.append((to, crate, pushes + 1))  #@ push
    return -1                                            #@ end
`,
        js: `
function neighbours(plan) {
  const rows = plan.length, cols = plan[0].length, near = [];
  const free = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && plan[r][c] !== '#';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const around = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]];
      near.push(around.map(([y, x]) => (free(y, x) ? y * cols + x : -1)));
    }
  }
  return near;
}

function reached(near, you, crate) {
  const seen = Array(near.length).fill(false), cells = [you];
  seen[you] = true;
  for (let i = 0; i < cells.length; i++) {
    for (const y of near[cells[i]]) {
      if (y < 0 || y === crate || seen[y]) continue;
      seen[y] = true;
      cells.push(y);
    }
  }
  return seen;
}

function fewestPushes(plan) {
  const near = neighbours(plan), text = plan.join(''), goal = text.indexOf('G');
  const known = Array(4 * text.length).fill(false);
  const waiting = [[text.indexOf('C'), text.indexOf('Y'), 0]];
  for (let i = 0; i < waiting.length; i++) {
    const [crate, you, pushes] = waiting[i];                 //@ take
    if (crate === goal) return pushes;                       //@ done
    const cells = reached(near, you, crate);                 //@ walk
    for (let d = 0; d < 4; d++) {
      const to = near[crate][d], behind = near[crate][(d + 2) % 4];
      if (to < 0 || behind < 0 || !cells[behind] || known[4 * to + d]) continue;
      known[4 * to + d] = true;                              //@ push
      waiting.push([to, crate, pushes + 1]);                 //@ push
    }
  }
  return -1;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] neighbours(String[] plan) {
    int rows = plan.length, cols = plan[0].length();
    int[][] near = new int[rows * cols][4], turn = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};
    for (int cell = 0; cell < rows * cols; cell++) {
      for (int d = 0; d < 4; d++) {
        int r = cell / cols + turn[d][0], c = cell % cols + turn[d][1];
        boolean free = r >= 0 && r < rows && c >= 0 && c < cols && plan[r].charAt(c) != '#';
        near[cell][d] = free ? r * cols + c : -1;
      }
    }
    return near;
  }

  static boolean[] reached(int[][] near, int you, int crate) {
    boolean[] seen = new boolean[near.length];
    Deque<Integer> cells = new ArrayDeque<>(List.of(you));
    seen[you] = true;
    while (!cells.isEmpty()) {
      for (int y : near[cells.poll()]) {
        if (y < 0 || y == crate || seen[y]) continue;
        seen[y] = true;
        cells.add(y);
      }
    }
    return seen;
  }

  static int fewestPushes(String[] plan) {
    int[][] near = neighbours(plan);
    String text = String.join("", plan);
    int goal = text.indexOf('G');
    boolean[][] known = new boolean[text.length()][4];
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.add(new int[]{text.indexOf('C'), text.indexOf('Y'), 0});
    while (!waiting.isEmpty()) {
      int[] state = waiting.poll();                          //@ take
      int crate = state[0], pushes = state[2];               //@ take
      if (crate == goal) return pushes;                      //@ done
      boolean[] cells = reached(near, state[1], crate);      //@ walk
      for (int d = 0; d < 4; d++) {
        int to = near[crate][d], behind = near[crate][(d + 2) % 4];
        if (to < 0 || behind < 0 || !cells[behind] || known[to][d]) continue;
        known[to][d] = true;                                 //@ push
        waiting.add(new int[]{to, crate, pushes + 1});       //@ push
      }
    }
    return -1;                                               //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<array<int, 4>> neighbours(const vector<string>& plan) {
  const int rows = plan.size(), cols = plan[0].size();
  const int down[] = {-1, 0, 1, 0}, right[] = {0, 1, 0, -1};
  vector<array<int, 4>> near(rows * cols);
  for (int cell = 0; cell < rows * cols; cell++) {
    for (int d = 0; d < 4; d++) {
      int r = cell / cols + down[d], c = cell % cols + right[d];
      bool free = r >= 0 && r < rows && c >= 0 && c < cols && plan[r][c] != '#';
      near[cell][d] = free ? r * cols + c : -1;
    }
  }
  return near;
}

vector<bool> reached(const vector<array<int, 4>>& near, int you, int crate) {
  vector<bool> seen(near.size(), false);
  vector<int> cells = {you};
  seen[you] = true;
  for (int i = 0; i < (int)cells.size(); i++) {
    for (int y : near[cells[i]]) {
      if (y < 0 || y == crate || seen[y]) continue;
      seen[y] = true;
      cells.push_back(y);
    }
  }
  return seen;
}

int fewestPushes(const vector<string>& plan) {
  auto near = neighbours(plan);
  string text;
  for (const string& row : plan) text += row;
  const int goal = text.find('G');
  vector<array<bool, 4>> known(text.size(), array<bool, 4>{});
  vector<array<int, 3>> waiting = {{(int)text.find('C'), (int)text.find('Y'), 0}};
  for (int i = 0; i < (int)waiting.size(); i++) {
    const auto [crate, you, pushes] = waiting[i];            //@ take
    if (crate == goal) return pushes;                        //@ done
    vector<bool> cells = reached(near, you, crate);          //@ walk
    for (int d = 0; d < 4; d++) {
      int to = near[crate][d], behind = near[crate][(d + 2) % 4];
      if (to < 0 || behind < 0 || !cells[behind] || known[to][d]) continue;
      known[to][d] = true;                                   //@ push
      waiting.push_back({to, crate, pushes + 1});            //@ push
    }
  }
  return -1;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Walks through the crate', js: changed({ free: 'true' }) },
    { name: 'Forgets that somebody has to push', js: changed({ ask: 'false' }) },
    { name: 'Asks only whether the cell behind is free', js: changed({ ask: 'behind < 0' }) },
    { name: 'Remembers only the cell of the crate', js: changed({ key: 'to' }) },
    { name: 'Pulls the crate as well', js: changed({ more: 'const away = to < 0 ? -1 : near[to][d]; if (away >= 0 && cells.has(to) && !known.has(-1 - (to * 4 + d))) { known.add(-1 - (to * 4 + d)); waiting.push([to, away, pushes + 1]); }' }) },
    { name: 'Counts the steps too', js: mixed('1') },
    { name: 'Counts the pushes on the shortest walk', js: mixed('(box === crate ? 0 : 1)') },
  ],
  mistakes: [
    { title: 'A state that is only the crate', text: 'The same crate cell with you on the left and with you on the right are two different situations. Often the crate has to come back to a cell it has been on, so that you get to its other side.', wrong: 'Remembers only the cell of the crate', shows: { plan: ['...#Y', '...CG'] } },
    { title: 'The crate stands in your way', text: 'The crate is an obstacle for you too, and it moves with each push. So the cells you can walk to have to be found anew for every state.', wrong: 'Walks through the crate', shows: { plan: ['...#Y', '...CG'] } },
    { title: 'Free is not the same as reachable', text: 'The cell behind the crate must not only be free, you also have to get there. Behind a wall it is of no use.', wrong: 'Asks only whether the cell behind is free', shows: { plan: ['Y#...', '.#.CG'] } },
    { title: 'One queue for free and paid steps', text: 'An ordinary queue hands out the states by the number of steps. The first arrival then has the shortest walk, not the fewest pushes.', wrong: 'Counts the pushes on the shortest walk', shows: { plan: ['...G.', '...CY', '...##'] } },
  ],
  questions: [
    { q: 'Why are four states for each crate cell enough?', a: 'After a push you stand on the cell which the crate has left, and that is one of its four neighbours. Only at the very beginning you may stand anywhere, so this one state comes on top.' },
    { q: 'Could the walk before every push be saved?', a: 'Yes. Two sides of a cell are connected without it if and only if they lie in the same ring-like block of the floor plan. These blocks can be found once with a depth-first search, and then the whole search takes O(r · c).' },
    { q: 'What if the walk should be short as well, among all ways with the fewest pushes?', a: 'Use all pairs of cells and give each state two numbers, pushes and steps. Always take the state with the fewest pushes, and among them the one with the fewest steps, from a heap.' },
    { q: 'Does it work with two crates?', a: 'In principle: a state is then both crate cells and your area. But 400 cells already give about 80,000 pairs of crates, and with each further crate the number grows about a hundredfold.' },
    { q: 'Would a guess of the distance that is left help?', a: 'Yes. The crate needs at least as many pushes as it is rows and columns away from its place. A search that adds this number, as A* does, looks at fewer states. The answer stays the same.' },
  ],
  related: ['fewest-walls-to-break', 'shortest-way-through-a-maze', 'measure-with-two-jugs', 'visit-all-points-with-few-steps'],
}
