const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const steps = (k) => (k === 1 ? '1 step' : `${k} steps`)
const aNumber = (k) => (/^8|^1[18]$/.test(k) ? `an ${k}` : `a ${k}`)
const litres = (k) => (k === 1 ? '1 litre' : `${k} litres`)
// The two jugs lying on their side, one cell for each litre
const jugsOf = (first, second, x, y, tone = {}) => ({
  rows: [upTo(first).map((i) => (i < x ? i + 1 : '')), upTo(second).map((i) => (i < y ? i + 1 : ''))], left: [`${first} l`, `${second} l`],
  tone: { [tone.x ?? 'pair']: upTo(x).map((i) => [0, i]), ...(tone.y === undefined || tone.y === (tone.x ?? 'pair') ? { [tone.x ?? 'pair']: [...upTo(x).map((i) => [0, i]), ...upTo(y).map((i) => [1, i])] } : { [tone.y]: upTo(y).map((i) => [1, i]) }) },
})
// The table of all levels with the number of steps where it is known
const tableOf = (first, second, known) => ({ rows: upTo(first + 1).map((x) => upTo(second + 1).map((y) => known.get(`${x},${y}`) ?? '')), top: upTo(second + 1), left: upTo(first + 1) })

export default {
  rank: 442,
  title: 'Measure with two jugs',
  known: ['water pouring puzzle', 'breadth-first search over states'],
  also: ['water jug problem', 'die hard jug puzzle'],
  level: 'medium',
  tags: ['breadth-first search', 'graph', 'simulation', 'maths'],
  topics: ['graph-traversal', 'graphs', 'queues'],
  about: 'Two jugs without a scale, and a tap. In how few steps does one of them hold exactly the amount you need for the dough?',

  task: [
    'You need exactly `goal` litres of water for a dough. There is a tap, and there are two empty jugs that hold `first` and `second` litres. They have no marks on them.',
    'A step is one of three things: fill a jug to the brim, empty a jug into the sink, or pour from one jug into the other. When you pour, you go on until the first one is empty or the other one is full. Stopping in between would tell you nothing, for you could not say how much is where.',
    'Return the fewest steps after which one of the two jugs holds exactly `goal` litres. If that is impossible, return -1.',
  ],
  call: {
    name: 'fewestSteps',
    takes: {
      first: { type: 'int', label: 'First jug (litres)', min: 1, max: 1000, most: 8 },
      second: { type: 'int', label: 'Second jug (litres)', min: 1, max: 1000, most: 8 },
      goal: { type: 'int', label: 'Needed (litres)', min: 1, max: 1000, most: 20 },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: 4, second: 5, goal: 2 }, out: 6, why: 'Fill the 5, pour into the 4: 1 litre stays. Empty the 4, pour that litre in, fill the 5 again and top up the 4: 3 litres go, 2 stay.' },
    { in: { first: 7, second: 4, goal: 3 }, out: 2, why: 'Fill the 7 and pour into the 4 until that is full. Then 3 litres are left in the first jug. It does not matter which jug holds them.' },
    { in: { first: 6, second: 4, goal: 3 }, out: -1, why: 'Both jugs hold an even number of litres. So there is always an even number in each of them, whatever you do.' },
    { in: { first: 3, second: 5, goal: 8 }, out: -1, why: 'Two full jugs hold 8 litres together, but the 8 have to be in one jug, and none is that large.' },
  ],
  limits: [
    { is: 'Jugs of 1 to 1,000 litres', so: 'There are about a million pairs of levels. Trying all rows of steps without remembering them would never end.' },
    { is: 'The needed amount goes from 1 to 1,000 litres', met: ({ goal }) => goal === 1000 },
  ],
  hints: [
    'What do you have to know about the past to go on from here? Only how much is in the two jugs now. How many such pairs are there?',
    'You can get from each pair of levels to a few others in one step. “Fewest steps” in such a network: which walk visits everything in the order of its distance?',
    'After a step, can both jugs be partly filled? Look at which pairs of levels really occur, and which steps make sense from there.',
  ],
  asks: {
    views: { jugs: { type: 'grid', label: 'the jugs, one cell for each litre', look: 'table' } },
    *steps({ first, second, goal }) {
      const draw = (say, x, y, tone) => ({ say, jugs: jugsOf(first, second, x, y, tone) })
      yield draw(`Two empty jugs, one for ${first} litres and one for ${second}. Wanted are exactly ${goal} litres in one of them.`, 0, 0)
      yield draw('Step 1: fill the 5 to the brim. There is no other way to fill, because the jugs have no marks.', 0, 5, { x: 'pair', y: 'now' })
      yield draw('Step 2: pour into the 4 until it is full. 1 litre stays behind. Now you know both amounts exactly.', 4, 1, { x: 'now', y: 'pair' })
      yield draw('Pouring just half of it over is not allowed. Nobody could tell how much is in each jug then.', 2, 3, { x: 'bad', y: 'bad' })
      yield draw('Steps 3 and 4: empty the 4 and pour the 1 litre into it. Then fill the 5 again, that is step 5.', 1, 5, { x: 'pair', y: 'now' })
      yield draw('Step 6: top up the 4. It takes 3 litres, so 2 stay in the 5. That is the goal.', 4, 2, { x: 'gone', y: 'good' })
      yield draw('It works with 8 steps too, by pouring the other way. Wanted are the fewest, so return 6.', 4, 2, { x: 'gone', y: 'good' })
    },
  },
  cases: [
    { name: 'The goal is one of the jugs', in: { first: 3, second: 8, goal: 8 } },
    { name: 'Two equal jugs', in: { first: 5, second: 5, goal: 3 } },
    { name: 'The goal is larger than both jugs', in: { first: 5, second: 7, goal: 9 } },
    { name: 'One litre from 3 and 8', in: { first: 3, second: 8, goal: 1 } },
    { name: 'Better to pour from the small jug', in: { first: 3, second: 7, goal: 6 } },
    { name: 'Better to pour from the large jug', in: { first: 5, second: 8, goal: 6 } },
    { name: 'A jug of one litre', in: { first: 1, second: 6, goal: 4 } },
    { name: 'Common divisor 2, even goal', in: { first: 6, second: 8, goal: 4 } },
    { name: 'The largest jug, filled once', in: { first: 999, second: 1000, goal: 1000 } },
    { name: 'A jug for a single cup', in: { first: 3, second: 1, goal: 2 } },
  ],
  large: [100, 1000],
  random(r, n) {
    if (n) return { first: r.int(Math.ceil(n * 0.7), n), second: r.int(Math.ceil(n * 0.7), n), goal: r.int(1, Math.ceil(n * 0.6)) }
    return { first: r.int(1, 8), second: r.int(1, 8), goal: r.int(1, 9) }
  },
  worst: (n) => ({ first: Math.max(2, n), second: Math.max(1, n - 1), goal: Math.max(1, Math.floor(n / 2)) }),

  approaches: [
    {
      id: 'rings-over-all-levels',
      name: 'Try every step from every level, ring by ring',
      time: 'O(a · b)', space: 'O(a · b)',
      growth: false,
      cost: 'a and b are the sizes of the jugs. The table has (a + 1) · (b + 1) cells, each of them is taken out of the queue at most once, and there are 6 steps from each.',
      idea: [
        'All that counts is how much is in each jug. So every situation is a pair of numbers, a cell in a table: the row says how much is in the first jug, the column how much is in the second.',
        'A step leads from one cell to another. Begin at 0 and 0. Write a 1 into all cells that one step can reach, a 2 into all new ones that are one step further, and so on. A queue keeps them in the right order. A cell that has a number is never entered again, because you got there earlier.',
        'The first cell taken from the queue in which one of the two numbers is the goal gives the answer. If the queue runs empty, no way leads there.',
      ],
      right: 'The cells are reached in the order of their distance: before a cell with 3 steps comes up, all cells with 0, 1 and 2 have been looked at. So the number in a cell is the fewest steps to it, and the first cell that fits is the nearest one. Since all steps are tried from every cell, no reachable situation is missed.',
      use: 'For every puzzle in which a situation can be written down in a few numbers: more jugs, a goal for both jugs, or other rules for the steps.',
      views: { jugs: { type: 'grid', label: 'the jugs, one cell for each litre', look: 'table' }, table: { type: 'grid', label: 'row: first jug, column: second jug, steps', look: 'table' } },
      *steps({ first, second, goal }) {
        const known = new Map([['0,0', 0]]), queue = [[0, 0]], done = []
        const draw = (at, say, x, y, tone = {}, look) => ({ at, say, jugs: jugsOf(first, second, x, y, look), table: { ...tableOf(first, second, known), tone: { kept: done, ...tone } } })
        yield draw('begin', `Wanted are the fewest steps to ${litres(goal)} in one jug. Both jugs are empty: cell 0, 0 with 0 steps.`, 0, 0, { now: [[0, 0]] })
        for (const [x, y] of queue) {
          const n = known.get(`${x},${y}`)
          if (x === goal || y === goal) {
            yield draw('found', `Next in the queue: ${x} and ${y}. The ${x === goal ? 'first' : 'second'} jug holds ${litres(goal)}. All cells with fewer steps have been looked at, so the answer is ${n}.`, x, y, { good: [[x, y]] }, { x: x === goal ? 'good' : 'gone', y: y === goal ? 'good' : 'gone' })
            return n
          }
          const over = Math.min(x, second - y), back = Math.min(y, first - x), fresh = []
          for (const [p, q] of [[first, y], [x, second], [0, y], [x, 0], [x - over, y + over], [x + back, y - back]]) {
            if (known.has(`${p},${q}`)) continue
            known.set(`${p},${q}`, n + 1)
            queue.push([p, q])
            fresh.push([p, q])
          }
          const text = fresh.map(([p, q]) => `${p}, ${q}`)
          yield draw('look', `From ${x}, ${y} with ${steps(n)}, try all six. ${fresh.length ? `New: cell${fresh.length > 1 ? 's' : ''} ${text.length > 1 ? `${text.slice(0, -1).join(' and ')} and ${text.at(-1)}` : text[0]}, so ${fresh.length > 1 ? 'they get' : 'it gets'} ${aNumber(n + 1)}.` : 'All of them lead to cells that have a number already.'}`, x, y, { now: [[x, y]], pair: fresh })
          done.push([x, y])
        }
        yield draw('never', `The queue is empty. No cell with ${goal} can be reached, so the answer is -1. Only cells at the rim have a number: after each step one jug is full or empty.`, 0, 0)
        return -1
      },
      code: {
        python: `
from collections import deque

def fewest_steps(first, second, goal):
    steps = [[-1] * (second + 1) for _ in range(first + 1)]
    steps[0][0] = 0                            #@ begin
    queue = deque([(0, 0)])                    #@ begin
    while queue:
        x, y = queue.popleft()                 #@ look
        if x == goal or y == goal:             #@ found
            return steps[x][y]                 #@ found
        over = min(x, second - y)
        back = min(y, first - x)
        for p, q in (first, y), (x, second), (0, y), (x, 0), \\
                (x - over, y + over), (x + back, y - back):        #@ look
            if steps[p][q] < 0:
                steps[p][q] = steps[x][y] + 1  #@ look
                queue.append((p, q))
    return -1                                  #@ never
`,
        js: `
function fewestSteps(first, second, goal) {
  const steps = Array.from({ length: first + 1 }, () => Array(second + 1).fill(-1));
  steps[0][0] = 0;                             //@ begin
  const queue = [[0, 0]];                      //@ begin
  for (const [x, y] of queue) {                //@ look
    if (x === goal || y === goal) return steps[x][y];    //@ found
    const over = Math.min(x, second - y);
    const back = Math.min(y, first - x);
    const next = [[first, y], [x, second], [0, y], [x, 0],         //@ look
      [x - over, y + over], [x + back, y - back]];
    for (const [p, q] of next) {
      if (steps[p][q] < 0) {
        steps[p][q] = steps[x][y] + 1;         //@ look
        queue.push([p, q]);
      }
    }
  }
  return -1;                                   //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestSteps(int first, int second, int goal) {
    int[][] steps = new int[first + 1][second + 1];
    for (int[] row : steps) Arrays.fill(row, -1);
    steps[0][0] = 0;                           //@ begin
    Deque<int[]> queue = new ArrayDeque<>();
    queue.add(new int[] {0, 0});               //@ begin
    while (!queue.isEmpty()) {
      int[] cell = queue.poll();               //@ look
      int x = cell[0], y = cell[1];
      if (x == goal || y == goal) return steps[x][y];    //@ found
      int over = Math.min(x, second - y);
      int back = Math.min(y, first - x);
      int[][] next = {{first, y}, {x, second}, {0, y}, {x, 0},     //@ look
                      {x - over, y + over}, {x + back, y - back}};
      for (int[] to : next) {
        if (steps[to[0]][to[1]] < 0) {
          steps[to[0]][to[1]] = steps[x][y] + 1;         //@ look
          queue.add(to);
        }
      }
    }
    return -1;                                 //@ never
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int fewestSteps(int first, int second, int goal) {
  vector<vector<int>> steps(first + 1, vector<int>(second + 1, -1));
  steps[0][0] = 0;                             //@ begin
  queue<pair<int, int>> line;
  line.push({0, 0});                           //@ begin
  while (!line.empty()) {
    auto [x, y] = line.front();                //@ look
    line.pop();
    if (x == goal || y == goal) return steps[x][y];      //@ found
    int over = min(x, second - y);
    int back = min(y, first - x);
    vector<pair<int, int>> next = {{first, y}, {x, second}, {0, y}, {x, 0},   //@ look
                                   {x - over, y + over}, {x + back, y - back}};
    for (auto [p, q] : next) {
      if (steps[p][q] < 0) {
        steps[p][q] = steps[x][y] + 1;         //@ look
        line.push({p, q});
      }
    }
  }
  return -1;                                   //@ never
}
`,
      },
    },
    {
      id: 'keep-one-direction',
      name: 'Always pour in the same direction',
      time: 'O(a + b)', space: 'O(1)',
      growth: false,
      cost: 'a and b are the sizes of the jugs. Each direction comes back to two empty jugs after at most 2 · (a + b) steps. No table is needed.',
      idea: [
        'In the table of the first way only cells at the rim ever get a number. The reason: after each step one of the jugs is full or empty. So there are few situations, and few steps that make sense.',
        'Choose one jug to pour from and one to pour into, and keep to it. Three rules say what comes next: if the second is full, empty it. If the first is empty, fill it. Otherwise pour from the first into the second.',
        'Go on until the goal is in one jug or both are empty again. Then do the same with the jugs swapped. The smaller number of steps is the answer.',
      ],
      right: 'Look at any situation with one jug full or empty. Of the six steps, one goes back to where you came from, and most others lead to two empty jugs, two full ones, or one full and one empty, which you could have had in one or two steps from the start. Only a single step leads on to something new, and it keeps the direction. So a shortest way chooses its direction with the first jug it fills and never turns round. Trying both directions covers all shortest ways.',
      use: 'For this puzzle with two jugs. It is short enough to do in your head, and shows the way itself without looking back through a table.',
      views: { jugs: { type: 'grid', label: 'the jugs, one cell for each litre', look: 'table' }, table: { type: 'grid', label: 'row: first jug, column: second jug, steps', look: 'table' } },
      *steps({ first, second, goal }) {
        const found = []
        for (const [turn, [from, to]] of [[first, second], [second, first]].entries()) {
          const known = new Map([['0,0', 0]]), cell = (x, y) => (turn ? [y, x] : [x, y]), way = [[0, 0]]
          let x = 0, y = 0, n = 0, before
          const names = from === to ? (turn ? ['second jug', 'first jug'] : ['first jug', 'second jug']) : [`${from}`, `${to}`]
          const draw = (at, say, tone = {}, look = 'pair') => ({ at, say, vars: { steps: n, best: found.length ? found[0] : 'none' }, jugs: jugsOf(first, second, ...cell(x, y), turn ? { x: 'pair', y: look } : { x: look, y: 'pair' }), table: { ...tableOf(first, second, known), tone: { kept: way, ...tone }, arrows: before ? [[before, cell(x, y)]] : [] } })
          yield draw('begin', turn ? `Now the other direction: always from the ${names[0]} into the ${names[1]}. Begin with two empty jugs again.` : `Wanted are the fewest steps to ${litres(goal)}. First direction: always pour from the ${names[0]} into the ${names[1]}.`)
          let hit = false
          do {
            before = cell(x, y)
            const [u, v] = [x, y]
            let at, text
            if (y === to) { y = 0; at = 'empty'; text = `The ${names[1]} is full, so empty it.` } else if (x === 0) { x = from; at = 'fill'; text = `The ${names[0]} is empty, so fill it.` } else {
              const over = Math.min(x, to - y)
              x -= over; y += over; at = 'pour'
              text = `Pour from the ${names[0]} into the ${names[1]}: ${litres(over)}, then the ${y === to ? `${names[1]} is full` : `${names[0]} is empty`}.`
            }
            n++
            hit = x === goal || y === goal
            const [p, q] = cell(x, y), key = `${p},${q}`, back = !x && !y
            if (!back) known.set(key, n)
            void u; void v
            if (hit) yield draw([at, 'hit'], `Step ${n}. ${text} There are the ${litres(goal)}. ${found.length ? `The first direction took ${found[0] < 0 ? 'you nowhere' : steps(found[0])}.` : 'Remember this number.'}`, { good: [[p, q]] }, x === goal ? 'good' : 'pair')
            else yield draw(back ? [at, 'back'] : at, `Step ${n}. ${text} ${back ? `Both are empty again, and ${litres(goal)} never came up.` : `Now there are ${p} and ${q}.`}`, { now: [[p, q]] })
            way.push([p, q])
          } while (!hit && (x || y))
          found.push(hit ? n : -1)
        }
        const good = found.filter((k) => k >= 0), answer = good.length ? Math.min(...good) : -1
        yield { at: 'end', say: good.length ? `${found.map((k) => (k < 0 ? 'one direction never gets there' : steps(k))).join(' and ').replace(/^o/, 'O')}. Take the smaller number: ${answer}.` : `Neither direction gets to ${litres(goal)}, so it is impossible: -1.`, vars: { steps: answer, best: answer } }
        return answer
      },
      code: {
        python: `
def fewest_steps(first, second, goal):
    ways = [pour(first, second, goal), pour(second, first, goal)]
    found = [steps for steps in ways if steps > 0]
    return min(found, default=-1)              #@ end

# From the jug x into the jug y, never back
def pour(first, second, goal):
    x = y = steps = 0                          #@ begin
    while True:
        if y == second:                        #@ empty
            y = 0                              #@ empty
        elif x == 0:                           #@ fill
            x = first                          #@ fill
        else:
            over = min(x, second - y)          #@ pour
            x, y = x - over, y + over          #@ pour
        steps += 1
        if x == goal or y == goal:
            return steps                       #@ hit
        if x == 0 and y == 0:
            return -1                          #@ back
`,
        js: `
function fewestSteps(first, second, goal) {
  const ways = [pour(first, second, goal), pour(second, first, goal)];
  const found = ways.filter((steps) => steps > 0);
  return found.length ? Math.min(...found) : -1;         //@ end
}

// From the jug x into the jug y, never back
function pour(first, second, goal) {
  let x = 0, y = 0, steps = 0;                 //@ begin
  while (true) {
    if (y === second) {                        //@ empty
      y = 0;                                   //@ empty
    } else if (x === 0) {                      //@ fill
      x = first;                               //@ fill
    } else {
      const over = Math.min(x, second - y);    //@ pour
      x -= over;                               //@ pour
      y += over;                               //@ pour
    }
    steps++;
    if (x === goal || y === goal) return steps;          //@ hit
    if (x === 0 && y === 0) return -1;         //@ back
  }
}
`,
        java: `
class Solution {
  static int fewestSteps(int first, int second, int goal) {
    int one = pour(first, second, goal), other = pour(second, first, goal);
    if (one < 0 || other < 0) return Math.max(one, other);
    return Math.min(one, other);               //@ end
  }

  // From the jug x into the jug y, never back
  static int pour(int first, int second, int goal) {
    int x = 0, y = 0, steps = 0;               //@ begin
    while (true) {
      if (y == second) {                       //@ empty
        y = 0;                                 //@ empty
      } else if (x == 0) {                     //@ fill
        x = first;                             //@ fill
      } else {
        int over = Math.min(x, second - y);    //@ pour
        x -= over;                             //@ pour
        y += over;                             //@ pour
      }
      steps++;
      if (x == goal || y == goal) return steps;          //@ hit
      if (x == 0 && y == 0) return -1;         //@ back
    }
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

// From the jug x into the jug y, never back
int pour(int first, int second, int goal) {
  int x = 0, y = 0, steps = 0;                 //@ begin
  while (true) {
    if (y == second) {                         //@ empty
      y = 0;                                   //@ empty
    } else if (x == 0) {                       //@ fill
      x = first;                               //@ fill
    } else {
      int over = min(x, second - y);           //@ pour
      x -= over;                               //@ pour
      y += over;                               //@ pour
    }
    steps++;
    if (x == goal || y == goal) return steps;  //@ hit
    if (x == 0 && y == 0) return -1;           //@ back
  }
}

int fewestSteps(int first, int second, int goal) {
  int one = pour(first, second, goal), other = pour(second, first, goal);
  if (one < 0 || other < 0) return max(one, other);
  return min(one, other);                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Pours only from the first jug into the second',
      js: `
function fewestSteps(first, second, goal) {
  let x = 0, y = 0, steps = 0;
  do {
    if (y === second) y = 0;
    else if (x === 0) x = first;
    else { const over = Math.min(x, second - y); x -= over; y += over; }
    steps++;
    if (x === goal || y === goal) return steps;
  } while (x || y);
  return -1;
}
`,
    },
    {
      name: 'Looks for the goal only in the second jug',
      js: `
function fewestSteps(first, second, goal) {
  const seen = new Map([['0 0', 0]]), queue = [[0, 0]];
  for (const [x, y] of queue) {
    const steps = seen.get(x + ' ' + y), over = Math.min(x, second - y), back = Math.min(y, first - x);
    if (y === goal) return steps;
    for (const [p, q] of [[first, y], [x, second], [0, y], [x, 0], [x - over, y + over], [x + back, y - back]]) {
      if (!seen.has(p + ' ' + q)) { seen.set(p + ' ' + q, steps + 1); queue.push([p, q]); }
    }
  }
  return -1;
}
`,
    },
    {
      name: 'Is content when both jugs together hold the goal',
      js: `
function fewestSteps(first, second, goal) {
  const seen = new Map([['0 0', 0]]), queue = [[0, 0]];
  for (const [x, y] of queue) {
    const steps = seen.get(x + ' ' + y), over = Math.min(x, second - y), back = Math.min(y, first - x);
    if (x === goal || y === goal || x + y === goal) return steps;
    for (const [p, q] of [[first, y], [x, second], [0, y], [x, 0], [x - over, y + over], [x + back, y - back]]) {
      if (!seen.has(p + ' ' + q)) { seen.set(p + ' ' + q, steps + 1); queue.push([p, q]); }
    }
  }
  return -1;
}
`,
    },
    {
      name: 'Follows one way to its end before it tries another',
      js: `
function fewestSteps(first, second, goal) {
  const seen = new Set();
  const go = (x, y, steps) => {
    if (x === goal || y === goal) return steps;
    seen.add(x + ' ' + y);
    const over = Math.min(x, second - y), back = Math.min(y, first - x);
    for (const [p, q] of [[first, y], [x - over, y + over], [x, 0], [0, y], [x, second], [x + back, y - back]]) {
      if (seen.has(p + ' ' + q)) continue;
      const found = go(p, q, steps + 1);
      if (found >= 0) return found;
    }
    return -1;
  };
  return go(0, 0, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Trying only one direction', text: 'Both directions get to every amount that is possible, but not equally fast. With 3 and 8 litres you get 1 litre in 6 steps one way and in 12 the other way. Work out both and take the smaller number.', wrong: 'Pours only from the first jug into the second', shows: { first: 4, second: 3, goal: 2 } },
    { title: 'Watching only one jug', text: 'The rest often stays in the jug you pour out of. Whichever jug holds the goal, you are done, so check both after every step.', wrong: 'Looks for the goal only in the second jug', shows: { first: 5, second: 3, goal: 2 } },
    { title: 'Adding up the two jugs', text: 'In some versions of this puzzle the two amounts together count. Here the goal has to be in a single jug. Read closely, for the results are quite different.', wrong: 'Is content when both jugs together hold the goal', shows: { first: 2, second: 3, goal: 5 } },
    { title: 'Following one way to the end', text: 'If you go deeper and deeper and remember the cells you have seen, you do find a way, but any way. For the fewest steps the cells have to be visited in rings, all near ones before the farther ones.', wrong: 'Follows one way to its end before it tries another', shows: { first: 3, second: 5, goal: 4 } },
  ],
  questions: [
    { q: 'How can I tell at once whether it is possible?', a: 'The goal must not be larger than the larger jug, and it has to be a multiple of the greatest common divisor of the two sizes. With 6 and 4 litres you only get even amounts, with 5 and 4 every amount from 1 to 5.' },
    { q: 'Why does the greatest common divisor decide?', a: 'All water comes and goes in full jugs. So each amount is a number of times the first size plus or minus a number of times the second. Such sums are always multiples of the common divisor, and pouring in one direction goes through all of them.' },
    { q: 'What does this puzzle have to do with a graph?', a: 'Each pair of levels is a point, and each step an arrow to another point. Nobody draws this graph, it is worked out while you walk. Many puzzles become simple once you ask: what is a situation, and where can I go from here?' },
    { q: 'Does it also work with three jugs?', a: 'The rings do: a situation is then three numbers, and there are more steps to try. The trick with the two directions does not, because with three jugs there is more than one sensible step in each situation.' },
    { q: 'How do I print the steps and not only their number?', a: 'Write down for each cell from which one you came. When the goal is found, go back along these notes to the empty jugs and turn the list round.' },
  ],
  related: ['walk-a-graph-in-rings', 'fewest-links-between-two-points', 'word-ladder', 'greatest-common-divisor'],
}
