const STEP = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }
const NAME = { U: 'up', D: 'down', L: 'left', R: 'right' }
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1]
const text = ([r, c]) => `${r},${c}`

/** The field as a drawing: H is the head, o the rest of the body, F the food that lies there now. */
function field(rows, cols, body, food, tone = {}) {
  const cells = Array.from({ length: rows }, () => Array(cols).fill(''))
  if (food) cells[food[0]][food[1]] = 'F'
  body.forEach(([r, c], i) => { cells[r][c] = i === body.length - 1 ? 'H' : 'o' })
  return { rows: cells, left: cells.map((_, i) => i), top: cells[0].map((_, i) => i), tone: { ...tone, ...(tone.kept ? {} : { kept: body.filter((x) => !Object.values(tone).flat().some((y) => same(x, y))) }) } }
}

export default {
  rank: 434,
  title: 'A snake that eats and grows',
  known: ['snake game'],
  also: ['design snake game', 'queue and set together'],
  level: 'medium',
  tags: ['design', 'queue', 'hash set', 'simulation', 'matrix'],
  topics: ['queues', 'hash-tables'],
  about: 'A snake crawls over a field, grows with every bite and must not run into itself. Find out quickly whether a move ends badly.',

  task: [
    'A snake crawls over a field with `rows` rows and `cols` columns. It begins in the top left corner, cell [0, 0], and is one cell long. Build a class `Snake`. `go(way)` moves its head one cell up, down, left or right, given as `U`, `D`, `L` or `R`, and returns how long the snake is afterwards.',
    '`food` lists the places where food appears, one after the other: the next piece appears only when the one before was eaten. If the head arrives at the piece that lies there now, the snake grows by one, and its tail stays where it is. Otherwise the last cell of the tail becomes free first, and then the head arrives.',
    'If the head would leave the field or arrive at a cell that the snake still covers, the walk is over. This call and all later ones return -1.',
  ],
  call: {
    kind: 'class',
    name: 'Snake',
    takes: {
      rows: { type: 'int', label: 'Rows', min: 1, max: 200, most: 5 },
      cols: { type: 'int', label: 'Columns', min: 1, max: 200, most: 6 },
      food: { type: 'int[][]', label: 'Food in order [row, column]', min: 0, max: 199, least: 0, upTo: 10000, wide: 2, most: 6 },
      calls: { type: 'calls', label: 'Moves, one after the other', least: 1, upTo: 40000, most: 12 },
    },
    does: { go: { takes: { way: 'char' }, gives: 'int' } },
    valid({ rows, cols, food, calls }) {
      if (calls.some(([, way]) => !STEP[way])) return 'Each move is U, D, L or R.'
      const out = food.find(([r, c]) => r >= rows || c >= cols)
      if (out) return `The food at [${out}] lies outside of the field.`
    },
  },
  examples: [
    { in: { rows: 3, cols: 4, food: [[0, 2], [1, 2], [1, 1], [1, 0]], calls: [['go', 'R'], ['go', 'R'], ['go', 'D'], ['go', 'L'], ['go', 'U'], ['go', 'L'], ['go', 'D'], ['go', 'R'], ['go', 'D']] }, out: [1, 2, 3, 4, 4, 4, 5, -1, -1], why: 'After four moves the snake is 4 long and lies in a square. The move up works, because the tail leaves this cell just in time. With 5 cells the last move to the right hits its own body.' },
    { in: { rows: 1, cols: 5, food: [[0, 3], [0, 1]], calls: [['go', 'R'], ['go', 'R'], ['go', 'R'], ['go', 'L'], ['go', 'L']] }, out: [1, 1, 2, 2, 3], why: 'The head passes [0, 1] at the start, but this food appears only after the first one was eaten. A snake of 2 cells can turn on the spot.' },
    { in: { rows: 2, cols: 2, food: [], calls: [['go', 'D'], ['go', 'D'], ['go', 'U']] }, out: [1, -1, -1], why: 'The second move leaves the field. After that nothing counts any more, not even a move that would be allowed.' },
  ],
  limits: [
    { is: 'Up to 40,000 moves', so: 'Each move should need the same few steps, however long the snake has become.' },
    { is: 'Up to 10,000 pieces of food', so: 'The snake can be 10,001 cells long. Comparing the head with each of them at every move makes 350 million comparisons.' },
    { is: 'Fields of up to 200 by 200 cells', so: 'A table with one entry for each cell has 40,000 entries, which is no problem.', met: ({ rows, cols }) => rows === 200 && cols === 200 },
  ],
  hints: [
    'Play a few moves on paper. How many cells of the body change in one move, even if the snake is very long?',
    'The cell that becomes free is always the one the head entered longest ago. Which structure hands out the oldest first?',
    'A queue cannot tell quickly whether a cell is in it. Which second structure can, and what do you have to do with both at each move?',
  ],
  asks: {
    views: { field: { type: 'grid', look: 'map', label: 'H head, o body, F food' } },
    *steps() {
      const draw = (say, body, food, tone, vars = {}) => ({ say, vars, field: field(3, 4, body, food, tone) })
      yield draw('The snake begins in the corner and is one cell long. Each move is to tell its length, or -1 after a crash.', [[0, 0]], [0, 2])
      yield draw('After two moves to the right the head reaches the food. The snake grows to 2, and the next food appears.', [[0, 1], [0, 2]], [1, 2], { good: [[0, 2]] }, { answer: 2 })
      yield draw('Two more bites, and it is 4 long. Its tail lies at [0, 1], just above its head.', [[0, 1], [0, 2], [1, 2], [1, 1]], [1, 0], { now: [[0, 1]] }, { answer: 4 })
      yield draw('Up is allowed: there is no food, so the tail leaves [0, 1] first, and then the head arrives there.', [[0, 2], [1, 2], [1, 1], [0, 1]], [1, 0], { good: [[0, 1]] }, { answer: 4 })
      yield draw('Left, then down to the last food. Now the snake is 5 long.', [[1, 2], [1, 1], [0, 1], [0, 0], [1, 0]], null, { good: [[1, 0]] }, { answer: 5 })
      yield draw('A move to the right would hit [1, 1], which is in the middle of the body. It does not become free in time.', [[1, 2], [1, 1], [0, 1], [0, 0], [1, 0]], null, { bad: [[1, 1]] }, { answer: -1 })
    },
  },
  hidden: [
    { name: 'A field with a single cell', in: { rows: 1, cols: 1, food: [], calls: [['go', 'R'], ['go', 'L']] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Up from the corner', in: { rows: 3, cols: 3, food: [[1, 1]], calls: [['go', 'U'], ['go', 'D']] }, breaks: 'Code that goes on after a crash as if nothing had happened.', catches: ['Goes on after a crash as if nothing had happened'] },
    { name: 'Along all four edges without food', in: { rows: 2, cols: 3, food: [[0, 0]], calls: [['go', 'R'], ['go', 'R'], ['go', 'D'], ['go', 'L'], ['go', 'L'], ['go', 'U'], ['go', 'U']] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Turning back with three cells', in: { rows: 1, cols: 4, food: [[0, 1], [0, 2]], calls: [['go', 'R'], ['go', 'R'], ['go', 'L'], ['go', 'R']] }, breaks: 'Code that only looks at the edges and not at its own body.', catches: ['Only looks at the edges and not at its own body', 'Goes on after a crash as if nothing had happened'] },
    { name: 'Four cells going round and round', in: { rows: 2, cols: 2, food: [[0, 1], [1, 1], [1, 0]], calls: [['go', 'R'], ['go', 'D'], ['go', 'L'], ['go', 'U'], ['go', 'R'], ['go', 'D'], ['go', 'L']] }, breaks: 'Code that lets the tail leave only after the head has arrived.', catches: ['Lets the tail leave only after the head has arrived'] },
    { name: 'Food under its own tail', in: { rows: 2, cols: 2, food: [[0, 1], [1, 1], [1, 0], [0, 0]], calls: [['go', 'R'], ['go', 'D'], ['go', 'L'], ['go', 'U'], ['go', 'R']] }, breaks: 'Code that only looks at the edges and not at its own body.', catches: ['Only looks at the edges and not at its own body'] },
    { name: 'Over the right edge', in: { rows: 3, cols: 2, food: [[0, 1]], calls: [['go', 'R'], ['go', 'R'], ['go', 'L']] }, breaks: 'Code that goes on after a crash as if nothing had happened.', catches: ['Goes on after a crash as if nothing had happened'] },
    { name: 'Over the left edge', in: { rows: 3, cols: 3, food: [[1, 0]], calls: [['go', 'D'], ['go', 'L'], ['go', 'R']] }, breaks: 'Code that goes on after a crash as if nothing had happened.', catches: ['Goes on after a crash as if nothing had happened'] },
    { name: 'The second food is passed too early', in: { rows: 2, cols: 4, food: [[0, 2], [0, 1], [1, 1]], calls: [['go', 'R'], ['go', 'R'], ['go', 'D'], ['go', 'L'], ['go', 'U'], ['go', 'R'], ['go', 'D'], ['go', 'L']] }, breaks: 'Code that eats every piece of food, whether it is its turn or not.', catches: ['Eats every piece of food, whether it is its turn or not'] },
    { name: 'A field with a single square', in: { rows: 1, cols: 1, food: [], calls: [['go', 'R']] }, breaks: 'Code that only looks at the wall after the move, or that lets the snake come back in on the other side.' },
    { name: 'Random, size 40,000', size: 40000, make: 'random', breaks: 'Code that eats every piece of food, whether it is its turn or not.', catches: ['Only looks at the edges and not at its own body', 'Eats every piece of food, whether it is its turn or not'] },
    { name: 'Hardest, size 40,000', size: 40000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.', near: ['compare-with-the-whole-body: python'] },
  ],
  random(r, n = r.int(4, 12)) {
    const big = n > 12, rows = big ? r.int(20, 40) : r.int(2, 4), cols = big ? r.int(20, 40) : r.int(2, 5)
    const body = [0], food = [], calls = [], covered = new Set([0])
    let head = [0, 0], tail = 0, visited = new Set([0]), stuck = false
    const reach = (way) => [head[0] + STEP[way][0], head[1] + STEP[way][1]]
    const inside = ([row, col]) => row >= 0 && col >= 0 && row < rows && col < cols
    while (calls.length < n) {
      const open = (to) => inside(to) && !covered.has(to[0] * cols + to[1])
      const free = stuck ? [] : Object.keys(STEP).filter((way) => open(reach(way)))
      // A long snake looks for room, or the large tests would be over after a few moves.
      const roomy = big && r.chance(0.8) ? free.filter((way) => { const [row, col] = reach(way); return Object.values(STEP).filter(([a, b]) => open([row + a, col + b])).length > 1 }) : []
      const way = roomy.length ? r.pick(roomy) : free.length && r.chance(big ? 1 : 0.9) ? r.pick(free) : r.pick(['U', 'D', 'L', 'R'])
      const to = reach(way), cell = to[0] * cols + to[1]
      calls.push(['go', way])
      if (stuck || !inside(to)) { stuck = true; continue }
      if (food.length < (big ? 10000 : 6) && !visited.has(cell) && r.chance(big ? (food.length < 12 ? 0.3 : 0.01) : 0.6)) { food.push(to); visited = new Set() }
      else { visited.add(cell); covered.delete(body[tail++]) }
      if (covered.has(cell)) stuck = true
      covered.add(cell)
      body.push(cell)
      head = to
    }
    return { rows, cols, food, calls }
  },
  worst(n) {
    const side = Math.min(200, Math.ceil(Math.sqrt(n + 1))), way = (i) => (i % side === 0 ? 'D' : Math.floor(i / side) % 2 ? 'L' : 'R')
    const place = (i) => { const row = Math.floor(i / side), at = i % side; return [row, row % 2 ? side - 1 - at : at] }
    return { rows: side, cols: side, food: Array.from({ length: Math.floor(n / 4) }, (_, i) => place(i + 1)), calls: Array.from({ length: n }, (_, i) => ['go', way(i + 1)]) }
  },

  approaches: [
    {
      id: 'compare-with-the-whole-body',
      name: 'Compare the head with the whole body',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n moves. Moving is quick, but each move compares the new place with every cell of the body. After many bites these are up to n.',
      idea: 'Write down the cells of the snake in the order in which the head entered them: the tail first, the head last. For a move, work out the new place. If there is food, count it as eaten, otherwise take the first cell off the list. Then look through the list for the new place. If it is not there, append it.',
      right: 'The list always holds exactly the cells that the snake covers. The tail leaves before the comparison, as the task says, and only if nothing was eaten. So a match means that the body is really in the way.',
      use: 'For a small field or a snake that stays short. It needs one list and nothing else.',
      views: { field: { type: 'grid', look: 'map', label: 'H head, o body, F food' }, body: { type: 'row', label: 'body, tail first', index: false } },
      *steps({ rows, cols, food, calls }) {
        let body = [[0, 0]], eaten = 0, over = false
        const out = []
        const draw = (at, say, tone = {}, rowTone = {}, vars = {}) => ({ at, say, vars: { length: body.length, ...vars }, field: field(rows, cols, body, food[eaten], tone), body: { cells: body.map(text), tone: rowTone } })
        yield draw('begin', `The body is a list of cells, for now only 0,0. At each move the question is: does the head hit one of them?`)
        for (const [, way] of calls) {
          if (over) {
            out.push(-1)
            yield draw('over', `${way}: the walk is over since the crash. The answer is -1.`, {}, {}, { answer: -1 })
            continue
          }
          const to = [body.at(-1)[0] + STEP[way][0], body.at(-1)[1] + STEP[way][1]], eats = same(to, food[eaten])
          if (to[0] < 0 || to[1] < 0 || to[0] >= rows || to[1] >= cols) {
            over = true
            out.push(-1)
            yield draw(['step', 'crash'], `${way}: the head would go to ${text(to)}, and that is outside of the field. The walk is over.`, { bad: [body.at(-1)] }, {}, { answer: -1 })
            continue
          }
          const tail = body[0]
          if (eats) eaten++
          else body = body.slice(1)
          const hit = body.findIndex((x) => same(x, to)), n = body.length
          const why = eats ? `at ${text(to)} lies food, so the tail stays.` : `no food at ${text(to)}, so the tail leaves ${text(tail)}.`
          if (hit >= 0) {
            over = true
            out.push(-1)
            yield draw(['step', 'search', 'crash'], `${way}: ${why} ${hit === 0 ? 'The first comparison' : `Comparison ${hit + 1}`} finds ${text(to)} in the body: a crash.`, { bad: [to] }, { bad: [hit] }, { answer: -1 })
            continue
          }
          body = [...body, to]
          out.push(body.length)
          yield draw(['step', eats ? 'eat' : 'tail', 'search', 'move'], `${way}: ${why} ${n ? `Comparing with ${n === 1 ? 'one cell' : n === 2 ? 'both cells' : `all ${n} cells`} finds nothing.` : 'No other cell is left to compare with.'}`, { good: [to] }, { now: body.map((_, i) => i).slice(0, n), good: [n] }, { answer: body.length })
        }
        yield draw([], `All ${calls.length} moves are answered.`)
        return out
      },
      code: {
        python: `
from collections import deque

STEP = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

class Snake:
    def __init__(self, rows, cols, food):
        self.rows, self.cols, self.food = rows, cols, food
        self.eaten = 0                           #@ begin
        self.row = self.col = 0                  #@ begin
        # each cell as row * cols + column
        self.body = deque([0])                   #@ begin
        self.over = False                        #@ begin

    def go(self, way):
        if self.over:                            #@ over
            return -1                            #@ over
        self.row += STEP[way][0]                 #@ step
        self.col += STEP[way][1]                 #@ step
        cell = self.row * self.cols + self.col
        if self.eaten < len(self.food) and self.food[self.eaten] == [self.row, self.col]:
            self.eaten += 1                      #@ eat
        else:
            self.body.popleft()                  #@ tail
        inside = 0 <= self.row < self.rows and 0 <= self.col < self.cols
        if not inside or cell in self.body:      #@ search
            self.over = True                     #@ crash
            return -1                            #@ crash
        self.body.append(cell)                   #@ move
        return len(self.body)                    #@ move
`,
        js: `
const STEP = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

class Snake {
  constructor(rows, cols, food) {
    Object.assign(this, { rows, cols, food });
    this.eaten = 0;                              //@ begin
    this.row = this.col = 0;                     //@ begin
    // each cell as row * cols + column
    this.body = [0];                             //@ begin
    this.over = false;                           //@ begin
  }
  go(way) {
    if (this.over) return -1;                    //@ over
    this.row += STEP[way][0];                    //@ step
    this.col += STEP[way][1];                    //@ step
    const { row, col } = this, cell = row * this.cols + col;
    const next = this.food[this.eaten];
    if (next && next[0] === row && next[1] === col) {
      this.eaten++;                              //@ eat
    } else {
      this.body.shift();                         //@ tail
    }
    const inside = row >= 0 && col >= 0 && row < this.rows && col < this.cols;
    if (!inside || this.body.includes(cell)) {   //@ search
      this.over = true;                          //@ crash
      return -1;                                 //@ crash
    }
    this.body.push(cell);                        //@ move
    return this.body.length;                     //@ move
  }
}
`,
        java: `
import java.util.*;

class Snake {
  private final int rows, cols;
  private final int[][] food;
  private int eaten = 0, row = 0, col = 0;       //@ begin
  // each cell as row * cols + column
  private final Deque<Integer> body = new ArrayDeque<>();   //@ begin
  private boolean over = false;                  //@ begin

  Snake(int rows, int cols, int[][] food) {
    this.rows = rows;
    this.cols = cols;
    this.food = food;
    body.add(0);                                 //@ begin
  }

  int go(char way) {
    if (over) return -1;                         //@ over
    row += way == 'D' ? 1 : way == 'U' ? -1 : 0;   //@ step
    col += way == 'R' ? 1 : way == 'L' ? -1 : 0;   //@ step
    int cell = row * cols + col;
    if (eaten < food.length && food[eaten][0] == row && food[eaten][1] == col) {
      eaten++;                                   //@ eat
    } else {
      body.removeFirst();                        //@ tail
    }
    boolean inside = row >= 0 && col >= 0 && row < rows && col < cols;
    if (!inside || body.contains(cell)) {        //@ search
      over = true;                               //@ crash
      return -1;                                 //@ crash
    }
    body.addLast(cell);                          //@ move
    return body.size();                          //@ move
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

class Snake {
  int rows, cols;
  vector<vector<int>> food;
  int eaten = 0, row = 0, col = 0;               //@ begin
  // each cell as row * cols + column
  deque<int> body{0};                            //@ begin
  bool over = false;                             //@ begin

 public:
  Snake(int rows, int cols, vector<vector<int>> food)
      : rows(rows), cols(cols), food(food) {}

  int go(char way) {
    if (over) return -1;                         //@ over
    row += way == 'D' ? 1 : way == 'U' ? -1 : 0;   //@ step
    col += way == 'R' ? 1 : way == 'L' ? -1 : 0;   //@ step
    int cell = row * cols + col;
    if (eaten < (int)food.size() && food[eaten][0] == row && food[eaten][1] == col) {
      eaten++;                                   //@ eat
    } else {
      body.pop_front();                          //@ tail
    }
    bool inside = row >= 0 && col >= 0 && row < rows && col < cols;
    if (!inside || find(body.begin(), body.end(), cell) != body.end()) {   //@ search
      over = true;                               //@ crash
      return -1;                                 //@ crash
    }
    body.push_back(cell);                        //@ move
    return body.size();                          //@ move
  }
};
`,
      },
    },
    {
      id: 'queue-and-set',
      name: 'A queue for the order, a set for the question',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n moves. Each one takes at most one cell out of the queue and the set, puts one into both, and asks the set once. The length of the snake plays no part.',
      idea: [
        'In a move the middle of the snake does not change. One cell becomes free at the tail, one is covered at the head. So there is no reason to touch the others.',
        'Which cell becomes free? The one entered longest ago. A queue hands out exactly this one: cells enter at the back and leave in front.',
        'Is the new cell covered? A set answers that in one look. So keep the same cells twice, in a queue for the order and in a set for the question, and change both at each move.',
      ],
      right: 'Queue and set always hold the same cells, because each change is made in both. The queue is in the order of entering, so its front is the end of the tail. The free cell is taken out of the set before the question is asked, therefore the head may follow into the cell that the tail has just left.',
      use: 'As a rule when you need both the order of things and a quick “is it in there”. The same pair keeps the last pages of a store or the letters of a window.',
      views: { field: { type: 'grid', look: 'map', label: 'H head, o body, F food' }, body: { type: 'queue', label: 'queue, the tail in front' }, covered: { type: 'set', label: 'set of covered cells' } },
      *steps({ rows, cols, food, calls }) {
        let body = [[0, 0]], eaten = 0, over = false
        const out = [], covered = new Set(['0,0'])
        const draw = (at, say, tone = {}, queueTone = {}, setTone = {}, vars = {}) => ({ at, say, vars: { length: body.length, ...vars }, field: field(rows, cols, body, food[eaten], tone), body: { cells: body.map(text), tone: queueTone }, covered: { cells: [...covered], tone: setTone } })
        yield draw('begin', 'The same cells are kept twice. The queue knows which one leaves next, the set knows whether a cell is covered.')
        for (const [, way] of calls) {
          if (over) {
            out.push(-1)
            yield draw('over', `${way}: after a crash every answer is -1. Queue and set are not touched any more.`, {}, {}, {}, { answer: -1 })
            continue
          }
          const to = [body.at(-1)[0] + STEP[way][0], body.at(-1)[1] + STEP[way][1]], eats = same(to, food[eaten])
          if (to[0] < 0 || to[1] < 0 || to[0] >= rows || to[1] >= cols) {
            over = true
            out.push(-1)
            yield draw(['step', 'crash'], `${way}: ${text(to)} is outside of the field. That is a crash, and the set need not be asked.`, { bad: [body.at(-1)] }, {}, {}, { answer: -1 })
            continue
          }
          if (eats) {
            eaten++
            yield draw(['step', 'eat'], `${way}: the head eats the food at ${text(to)}. The tail stays, so nothing leaves the queue.`, { pair: [to] })
          } else {
            yield draw(['step', 'tail'], `${way}: no food at ${text(to)}. The front of the queue is ${text(body[0])}, so this cell becomes free.`, { gone: [body[0]] }, { bad: [0] }, { bad: [text(body[0])] })
            covered.delete(text(body[0]))
            body = body.slice(1)
          }
          if (covered.has(text(to))) {
            over = true
            out.push(-1)
            yield draw(['ask', 'crash'], `Is ${text(to)} in the set? Yes, the body lies there. One look was enough to see the crash.`, { bad: [to] }, {}, { bad: [text(to)] }, { answer: -1 })
            continue
          }
          body = [...body, to]
          covered.add(text(to))
          out.push(body.length)
          yield draw(['ask', 'move'], `Is ${text(to)} in the set? No, so the head arrives. The cell goes into both, and the length is ${body.length}.`, { good: [to] }, { good: [body.length - 1] }, { good: [text(to)] }, { answer: body.length })
        }
        yield draw([], `All ${calls.length} moves are answered, each with one look into the set at most.`)
        return out
      },
      code: {
        python: `
from collections import deque

STEP = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

class Snake:
    def __init__(self, rows, cols, food):
        self.rows, self.cols, self.food = rows, cols, food
        self.eaten = 0                           #@ begin
        self.row = self.col = 0                  #@ begin
        # each cell as row * cols + column
        self.body = deque([0]) #@ begin
        self.covered = {0}                       #@ begin
        self.over = False                        #@ begin

    def go(self, way):
        if self.over:                            #@ over
            return -1                            #@ over
        self.row += STEP[way][0]                 #@ step
        self.col += STEP[way][1]                 #@ step
        cell = self.row * self.cols + self.col
        if self.eaten < len(self.food) and self.food[self.eaten] == [self.row, self.col]:
            self.eaten += 1                      #@ eat
        else:
            self.covered.remove(self.body.popleft())   #@ tail
        inside = 0 <= self.row < self.rows and 0 <= self.col < self.cols
        if not inside or cell in self.covered:   #@ ask
            self.over = True                     #@ crash
            return -1                            #@ crash
        self.body.append(cell)                   #@ move
        self.covered.add(cell)                   #@ move
        return len(self.body)                    #@ move
`,
        js: `
const STEP = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

class Snake {
  constructor(rows, cols, food) {
    Object.assign(this, { rows, cols, food });
    this.eaten = 0;                              //@ begin
    this.row = this.col = 0;                     //@ begin
    // each cell as row * cols + column
    this.body = [0]; //@ begin
    // the queue begins at this place
    this.tail = 0; //@ begin
    this.covered = new Set([0]);                 //@ begin
    this.over = false;                           //@ begin
  }
  go(way) {
    if (this.over) return -1;                    //@ over
    this.row += STEP[way][0];                    //@ step
    this.col += STEP[way][1];                    //@ step
    const { row, col } = this, cell = row * this.cols + col;
    const next = this.food[this.eaten];
    if (next && next[0] === row && next[1] === col) {
      this.eaten++;                              //@ eat
    } else {
      this.covered.delete(this.body[this.tail++]);   //@ tail
    }
    const inside = row >= 0 && col >= 0 && row < this.rows && col < this.cols;
    if (!inside || this.covered.has(cell)) {     //@ ask
      this.over = true;                          //@ crash
      return -1;                                 //@ crash
    }
    this.body.push(cell);                        //@ move
    this.covered.add(cell);                      //@ move
    return this.covered.size;                    //@ move
  }
}
`,
        java: `
import java.util.*;

class Snake {
  private final int rows, cols;
  private final int[][] food;
  private int eaten = 0, row = 0, col = 0;       //@ begin
  // each cell as row * cols + column
  private final Deque<Integer> body = new ArrayDeque<>();   //@ begin
  private final Set<Integer> covered = new HashSet<>();     //@ begin
  private boolean over = false;                  //@ begin

  Snake(int rows, int cols, int[][] food) {
    this.rows = rows;
    this.cols = cols;
    this.food = food;
    body.add(0);                                 //@ begin
    covered.add(0);                              //@ begin
  }

  int go(char way) {
    if (over) return -1;                         //@ over
    row += way == 'D' ? 1 : way == 'U' ? -1 : 0;   //@ step
    col += way == 'R' ? 1 : way == 'L' ? -1 : 0;   //@ step
    int cell = row * cols + col;
    if (eaten < food.length && food[eaten][0] == row && food[eaten][1] == col) {
      eaten++;                                   //@ eat
    } else {
      covered.remove(body.removeFirst());        //@ tail
    }
    boolean inside = row >= 0 && col >= 0 && row < rows && col < cols;
    if (!inside || covered.contains(cell)) {     //@ ask
      over = true;                               //@ crash
      return -1;                                 //@ crash
    }
    body.addLast(cell);                          //@ move
    covered.add(cell);                           //@ move
    return body.size();                          //@ move
  }
}
`,
        cpp: `
#include <queue>
#include <unordered_set>
#include <vector>
using namespace std;

class Snake {
  int rows, cols;
  vector<vector<int>> food;
  int eaten = 0, row = 0, col = 0;               //@ begin
  // each cell as row * cols + column
  queue<int> body;
  unordered_set<int> covered{0};                 //@ begin
  bool over = false;                             //@ begin

 public:
  Snake(int rows, int cols, vector<vector<int>> food)
      : rows(rows), cols(cols), food(food) {
    body.push(0);                                //@ begin
  }

  int go(char way) {
    if (over) return -1;                         //@ over
    row += way == 'D' ? 1 : way == 'U' ? -1 : 0;   //@ step
    col += way == 'R' ? 1 : way == 'L' ? -1 : 0;   //@ step
    int cell = row * cols + col;
    if (eaten < (int)food.size() && food[eaten][0] == row && food[eaten][1] == col) {
      eaten++;                                   //@ eat
    } else {
      covered.erase(body.front());               //@ tail
      body.pop();                                //@ tail
    }
    bool inside = row >= 0 && col >= 0 && row < rows && col < cols;
    if (!inside || covered.count(cell)) {        //@ ask
      over = true;                               //@ crash
      return -1;                                 //@ crash
    }
    body.push(cell);                             //@ move
    covered.insert(cell);                        //@ move
    return body.size();                          //@ move
  }
};
`,
      },
    },
    {
      id: 'write-the-time-into-the-field',
      name: 'Write the time into each cell',
      time: 'O(n)', space: 'O(r · c)',
      cost: 'For n moves on a field with r rows and c columns. Each move reads one cell and writes one. The body is not stored anywhere, but the whole field is.',
      idea: [
        'A snake of length 5 covers the 5 cells that its head entered last. So its body is nothing but its own recent past.',
        'Count the moves, and write into each cell the number of the move with which the head entered it. A cell entered 5 or more moves ago is free again. A later visit writes a newer number over the old one.',
        'For the question whether the new cell is covered, subtract its number from the current one. If the difference is smaller than the length, the body still lies there.',
      ],
      right: 'With each move the head enters one cell. When nothing is eaten, the oldest covered cell becomes free, so the last `size` entered cells stay covered. With a bite nothing becomes free and `size` rises by one, so the rule holds again. The cell under the head has the difference 0, the end of the tail has `size` − 1, and everything older is free.',
      use: 'When the field is small and memory is there anyway. Writing down when something happened, instead of deleting it later, helps in many simulations.',
      views: { times: { type: 'grid', look: 'map', label: 'move with which the head came' } },
      *steps({ rows, cols, food, calls }) {
        const times = Array.from({ length: rows }, () => Array(cols).fill(''))
        const out = []
        let time = 0, size = 1, eaten = 0, over = false, at = [0, 0]
        times[0][0] = 0
        const covered = () => times.flatMap((line, r) => line.flatMap((t, c) => (t !== '' && time - t < size ? [[r, c]] : [])))
        const old = () => times.flatMap((line, r) => line.flatMap((t, c) => (t !== '' && time - t >= size ? [[r, c]] : [])))
        const draw = (marksOf, say, tone = {}, vars = {}) => {
          const taken = Object.values(tone).flat(), rest = (xs) => xs.filter((x) => !taken.some((y) => same(x, y)))
          return { at: marksOf, say, vars: { time, size, ...(food[eaten] ? { food: text(food[eaten]) } : {}), ...vars }, times: { rows: times.map((line) => [...line]), left: times.map((_, i) => i), top: times[0].map((_, i) => i), tone: { ...tone, kept: rest(covered()), gone: rest(old()) } } }
        }
        yield draw('begin', 'The head has been at 0,0 since move 0. Each cell shall tell when the head came, and from that we see whether it is covered.')
        for (const [, way] of calls) {
          if (over) {
            out.push(-1)
            yield draw('over', `${way}: the snake has crashed, so the answer stays -1.`, {}, { answer: -1 })
            continue
          }
          at = [at[0] + STEP[way][0], at[1] + STEP[way][1]]
          time++
          const inside = at[0] >= 0 && at[1] >= 0 && at[0] < rows && at[1] < cols
          if (!inside) {
            over = true
            out.push(-1)
            yield draw(['step', 'wall'], `${way}: ${text(at)} does not exist on this field. That is a crash.`, {}, { answer: -1 })
            continue
          }
          const eats = same(at, food[eaten])
          if (eats) { eaten++; size++ }
          const then = times[at[0]][at[1]], ago = then === '' ? null : time - then
          const bite = eats ? `Food, so the size is ${size} now. ` : ''
          if (ago !== null && ago < size) {
            over = true
            out.push(-1)
            yield draw(['step', 'ask', 'crash'], `${way}, move ${time}: ${bite}${text(at)} was entered at move ${then}, ${ago} moves ago. That is less than the size ${size}, so the body still lies there.`, { bad: [at] }, { answer: -1 })
            continue
          }
          times[at[0]][at[1]] = time
          out.push(size)
          yield draw(['step', ...(eats ? ['eat'] : []), 'ask', 'move'], `${way}, move ${time}: ${bite}${ago === null ? `The head was never at ${text(at)}, so it is free.` : `${text(at)} was entered ${ago} moves ago, not less than the size ${size}. So it is free again.`} Write ${time} there.`, { good: [at] }, { answer: size })
        }
        yield draw([], `All ${calls.length} moves are answered, and no cell was ever deleted.`)
        return out
      },
      code: {
        python: `
STEP = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

class Snake:
    def __init__(self, rows, cols, food):
        self.rows, self.cols, self.food = rows, cols, food
        # each cell as row * cols + column
        self.times = [None] * (rows * cols)
        self.times[0] = 0                        #@ begin
        self.row = self.col = 0                  #@ begin
        self.time = self.eaten = 0               #@ begin
        self.over = False                        #@ begin

    def go(self, way):
        if self.over:                            #@ over
            return -1                            #@ over
        self.row += STEP[way][0]                 #@ step
        self.col += STEP[way][1]                 #@ step
        self.time += 1                           #@ step
        if not (0 <= self.row < self.rows and 0 <= self.col < self.cols):
            self.over = True                     #@ wall
            return -1                            #@ wall
        if self.eaten < len(self.food) and self.food[self.eaten] == [self.row, self.col]:
            self.eaten += 1                      #@ eat
        size = self.eaten + 1
        cell = self.row * self.cols + self.col
        then = self.times[cell]                  #@ ask
        if then is not None and self.time - then < size:   #@ ask
            self.over = True                     #@ crash
            return -1                            #@ crash
        self.times[cell] = self.time             #@ move
        return size                              #@ move
`,
        js: `
const STEP = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

class Snake {
  constructor(rows, cols, food) {
    Object.assign(this, { rows, cols, food });
    // each cell as row * cols + column
    this.times = Array(rows * cols).fill(-Infinity);
    this.times[0] = 0;                           //@ begin
    this.row = this.col = 0;                     //@ begin
    this.time = this.eaten = 0;                  //@ begin
    this.over = false;                           //@ begin
  }
  go(way) {
    if (this.over) return -1;                    //@ over
    this.row += STEP[way][0];                    //@ step
    this.col += STEP[way][1];                    //@ step
    this.time++;                                 //@ step
    const { row, col } = this, cell = row * this.cols + col;
    if (row < 0 || col < 0 || row >= this.rows || col >= this.cols) {
      this.over = true;                          //@ wall
      return -1;                                 //@ wall
    }
    const next = this.food[this.eaten];
    if (next && next[0] === row && next[1] === col) {
      this.eaten++;                              //@ eat
    }
    const size = this.eaten + 1;
    if (this.time - this.times[cell] < size) {   //@ ask
      this.over = true;                          //@ crash
      return -1;                                 //@ crash
    }
    this.times[cell] = this.time;                //@ move
    return size;                                 //@ move
  }
}
`,
        java: `
import java.util.*;

class Snake {
  private final int rows, cols;
  private final int[][] food;
  // each cell as row * cols + column
  private final int[] times;
  private int row = 0, col = 0;                  //@ begin
  private int time = 0, eaten = 0;               //@ begin
  private boolean over = false;                  //@ begin

  Snake(int rows, int cols, int[][] food) {
    this.rows = rows;
    this.cols = cols;
    this.food = food;
    times = new int[rows * cols];
    // so long ago that it is free for sure
    Arrays.fill(times, -1000000);
    times[0] = 0;                                //@ begin
  }

  int go(char way) {
    if (over) return -1;                         //@ over
    row += way == 'D' ? 1 : way == 'U' ? -1 : 0;   //@ step
    col += way == 'R' ? 1 : way == 'L' ? -1 : 0;   //@ step
    time++;                                      //@ step
    if (row < 0 || col < 0 || row >= rows || col >= cols) {
      over = true;                               //@ wall
      return -1;                                 //@ wall
    }
    if (eaten < food.length && food[eaten][0] == row && food[eaten][1] == col) {
      eaten++;                                   //@ eat
    }
    int size = eaten + 1, cell = row * cols + col;
    if (time - times[cell] < size) {             //@ ask
      over = true;                               //@ crash
      return -1;                                 //@ crash
    }
    times[cell] = time;                          //@ move
    return size;                                 //@ move
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Snake {
  int rows, cols;
  vector<vector<int>> food;
  // each cell as row * cols + column
  vector<int> times;
  int row = 0, col = 0;                          //@ begin
  int time = 0, eaten = 0;                       //@ begin
  bool over = false;                             //@ begin

 public:
  Snake(int rows, int cols, vector<vector<int>> food)
      // -1000000 is so long ago that the cell is free for sure
      : rows(rows), cols(cols), food(food), times(rows * cols, -1000000) {
    times[0] = 0;                                //@ begin
  }

  int go(char way) {
    if (over) return -1;                         //@ over
    row += way == 'D' ? 1 : way == 'U' ? -1 : 0;   //@ step
    col += way == 'R' ? 1 : way == 'L' ? -1 : 0;   //@ step
    time++;                                      //@ step
    if (row < 0 || col < 0 || row >= rows || col >= cols) {
      over = true;                               //@ wall
      return -1;                                 //@ wall
    }
    if (eaten < (int)food.size() && food[eaten][0] == row && food[eaten][1] == col) {
      eaten++;                                   //@ eat
    }
    int size = eaten + 1, cell = row * cols + col;
    if (time - times[cell] < size) {             //@ ask
      over = true;                               //@ crash
      return -1;                                 //@ crash
    }
    times[cell] = time;                          //@ move
    return size;                                 //@ move
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the tail leave only after the head has arrived',
      js: `
class Snake {
  constructor(rows, cols, food) { Object.assign(this, { rows, cols, food }); this.body = [[0, 0]]; this.eaten = 0; }
  go(way) {
    if (this.over) return -1;
    const [r, c] = this.body[this.body.length - 1], step = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[way];
    const row = r + step[0], col = c + step[1], next = this.food[this.eaten];
    if (row < 0 || col < 0 || row >= this.rows || col >= this.cols || this.body.some((x) => x[0] === row && x[1] === col)) {
      this.over = true;
      return -1;
    }
    this.body.push([row, col]);
    if (next && next[0] === row && next[1] === col) this.eaten++;
    else this.body.shift();
    return this.body.length;
  }
}
`,
    },
    {
      name: 'Only looks at the edges and not at its own body',
      js: `
class Snake {
  constructor(rows, cols, food) { Object.assign(this, { rows, cols, food }); this.row = this.col = this.eaten = 0; }
  go(way) {
    if (this.over) return -1;
    const step = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[way];
    this.row += step[0];
    this.col += step[1];
    if (this.row < 0 || this.col < 0 || this.row >= this.rows || this.col >= this.cols) { this.over = true; return -1; }
    const next = this.food[this.eaten];
    if (next && next[0] === this.row && next[1] === this.col) this.eaten++;
    return this.eaten + 1;
  }
}
`,
    },
    {
      name: 'Goes on after a crash as if nothing had happened',
      js: `
class Snake {
  constructor(rows, cols, food) { Object.assign(this, { rows, cols, food }); this.body = [[0, 0]]; this.eaten = 0; }
  go(way) {
    const [r, c] = this.body[this.body.length - 1], step = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[way];
    const row = r + step[0], col = c + step[1], next = this.food[this.eaten];
    const eats = next && next[0] === row && next[1] === col, rest = eats ? this.body : this.body.slice(1);
    if (row < 0 || col < 0 || row >= this.rows || col >= this.cols || rest.some((x) => x[0] === row && x[1] === col)) return -1;
    if (eats) this.eaten++;
    this.body = [...rest, [row, col]];
    return this.body.length;
  }
}
`,
    },
    {
      name: 'Eats every piece of food, whether it is its turn or not',
      js: `
class Snake {
  constructor(rows, cols, food) { Object.assign(this, { rows, cols }); this.body = [[0, 0]]; this.food = food.map((x) => x.join()); }
  go(way) {
    if (this.over) return -1;
    const [r, c] = this.body[this.body.length - 1], step = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[way];
    const row = r + step[0], col = c + step[1], at = this.food.indexOf(row + "," + col);
    if (at >= 0) this.food.splice(at, 1);
    else this.body.shift();
    if (row < 0 || col < 0 || row >= this.rows || col >= this.cols || this.body.some((x) => x[0] === row && x[1] === col)) {
      this.over = true;
      return -1;
    }
    this.body.push([row, col]);
    return this.body.length;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving head and tail in the wrong order', text: 'The head may enter the cell that the tail leaves in the same move. If you ask the set first and free the tail afterwards, a snake that goes round in a square of four cells crashes for no reason.', wrong: 'Lets the tail leave only after the head has arrived', shows: { rows: 2, cols: 2, food: [[0, 1], [1, 1], [1, 0]], calls: [['go', 'R'], ['go', 'D'], ['go', 'L'], ['go', 'U']] } },
    { title: 'Freeing the tail although it ate', text: 'With a bite the tail stays. So first find out whether there is food, then free the tail or not, and only then ask whether the new cell is covered. If food lies under the end of the tail, this order decides about life and death.' },
    { title: 'Taking food too early', text: 'Only one piece lies on the field at a time. A place later in the list is an empty cell until its turn comes. Compare with the piece at the place `eaten`, not with the whole list.', wrong: 'Eats every piece of food, whether it is its turn or not', shows: { rows: 1, cols: 5, food: [[0, 3], [0, 1]], calls: [['go', 'R']] } },
    { title: 'Not remembering the crash', text: 'After a crash all answers are -1. Without a variable for it the snake would crawl on from its last place, and the next move could look fine again.', wrong: 'Goes on after a crash as if nothing had happened', shows: { rows: 2, cols: 2, food: [], calls: [['go', 'U'], ['go', 'D']] } },
    { title: 'Using row and column as one number without care', text: '`row * cols + col` is different for every cell of the field, but not outside. In a field with 4 columns, [0, 4] gives the same number as [1, 0]. So check the edges with row and column, not with the number.' },
  ],
  questions: [
    { q: 'Why does the length not matter?', a: 'Because only the two ends of the snake move. All cells in between were covered before and are covered afterwards. A structure that leaves them alone has the same work for 5 cells and for 10,000.' },
    { q: 'Is the set enough without the queue?', a: 'No. The set tells whether a cell is covered, but not which one was entered first. Without this order you do not know which cell becomes free. The third way gets by without a queue, because it writes the time into each cell.' },
    { q: 'What if the snake should come back on the other side at an edge?', a: 'Then there is no crash at the edge. Work out the new row as `(row + step + rows) % rows` and the column in the same way. Everything else stays the same.' },
    { q: 'How would a real game place the food?', a: 'By chance on a free cell. To choose quickly you need all free cells in a list with places, and a map from the cell to its place. When the snake covers one, the last free cell moves into the gap.' },
    { q: 'Can the snake fill the whole field?', a: 'Yes, if it follows a way that visits each cell once and ends next to its beginning. Such a circle exists when the number of rows or of columns is even and both are at least 2. Walking along it, the head always follows the tail.' },
  ],
  related: ['set-that-can-pick-by-number', 'queue-in-a-ring'],
}
