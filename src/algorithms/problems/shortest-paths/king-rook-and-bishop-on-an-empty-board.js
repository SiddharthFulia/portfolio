const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]], SLANT = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const PIECES = [['king', [...STRAIGHT, ...SLANT], 1], ['rook', STRAIGHT, Infinity], ['bishop', SLANT, Infinity]]
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const say = ([r, c]) => `(${r}, ${c})`
const moves = (k) => (k === 1 ? '1 move' : `${k} moves`)
const board = (size, fields, tone = {}) => ({ rows: range(0, size).map((r) => range(0, size).map((c) => fields.find(([cell]) => cell[0] === r && cell[1] === c)?.[1] ?? '')), top: range(0, size), left: range(0, size), tone })
// All fields one move away from a field, until an edge or the reach of the piece ends it
function onward(size, [row, col], directions, reach) {
  const list = []
  for (const [down, right] of directions) for (let k = 1, r = row + down, c = col + right; k <= reach && r >= 0 && c >= 0 && r < size && c < size; k++, r += down, c += right) list.push([r, c])
  return list
}
// The fields on which a piece stops, for a shortest walk
function stops(name, size, start, goal) {
  const list = [start], [r1, c1] = start, [r2, c2] = goal
  if (same(start, goal)) return list
  if (name === 'king') { let [r, c] = start; while (r !== r2 || c !== c2) { r += Math.sign(r2 - r); c += Math.sign(c2 - c); list.push([r, c]) } return list }
  if (name === 'rook') return r1 !== r2 && c1 !== c2 ? [start, [r1, c2], goal] : [start, goal]
  if (Math.abs(r1 - r2) === Math.abs(c1 - c2)) return [start, goal]
  const turns = [[r1 + c1, r2 - c2], [r2 + c2, r1 - c1]].map(([plus, minus]) => [(plus + minus) / 2, (plus - minus) / 2])
  return [start, turns.find(([r, c]) => r >= 0 && c >= 0 && r < size && c < size), goal]
}
const chance = (r, size) => ({ size, start: [r.int(0, size - 1), r.int(0, size - 1)], goal: [r.int(0, size - 1), r.int(0, size - 1)] })
// The best solution with one line changed, for the wrong answers
const changed = ({ king = 'Math.max(down, right)', rook = '(down > 0) + (right > 0)', bishop = '(down + right) % 2 ? -1 : down === 0 && right === 0 ? 0 : down === right ? 1 : 2' }) => `
function fewestMoves(size, start, goal) {
  const down = Math.abs(start[0] - goal[0]), right = Math.abs(start[1] - goal[1]);
  return [${king}, ${rook}, ${bishop}];
}
`

export default {
  rank: 16009,
  title: 'King, rook and bishop on an empty board',
  known: ['Chebyshev distance'],
  also: ['chess piece distance', 'minimum number of king moves', 'bishop square colour'],
  level: 'easy',
  sections: ['matrices', 'graph-search'],
  parts: { 'shortest-paths': 'grid-paths' },
  tags: ['maths', 'breadth-first search', 'geometry'],
  topics: ['graph-traversal'],
  about: 'Three chess pieces want to get from one field to another. Say how many moves each of them needs, on a board of any size.',

  task: [
    'A chess board has `size` rows and `size` columns, both counted from 0. It is empty but for one piece on the field `start = [row, column]`, which should get to the field `goal`.',
    'The **king** goes one field per move, in any of the eight directions. The **rook** goes as far as it likes along its row or its column. The **bishop** goes as far as it likes along a diagonal. No piece can leave the board.',
    'Return three numbers: the fewest moves of a king, of a rook and of a bishop from `start` to `goal`, in this order. If a piece can never get there, its number is `-1`. If both fields are the same, no move is needed.',
  ],
  call: {
    name: 'fewestMoves',
    takes: {
      size: { type: 'int', label: 'Size of the board', min: 1, max: 1000000000, most: 8 },
      start: { type: 'int[]', label: 'Start [row, column]', min: 0, max: 999999999, least: 2, upTo: 2, most: 2 },
      goal: { type: 'int[]', label: 'Goal [row, column]', min: 0, max: 999999999, least: 2, upTo: 2, most: 2 },
    },
    gives: 'int[]',
    valid({ size, start, goal }) {
      for (const x of [...start, ...goal]) if (x >= size) return `There is no row or column ${x}. The last one is ${size - 1}.`
    },
  },
  examples: [
    { in: { size: 7, start: [5, 1], goal: [1, 3] }, out: [4, 2, 2], why: 'The king has to go up 4 rows and can go to the right on the way. The rook needs one move for the row and one for the column. The bishop goes to (2, 4) and from there to (1, 3).' },
    { in: { size: 5, start: [0, 2], goal: [0, 3] }, out: [1, 1, -1], why: 'The fields lie side by side. King and rook need one move, but the bishop always stays on fields of its own colour.' },
    { in: { size: 4, start: [3, 0], goal: [3, 0] }, out: [0, 0, 0], why: 'The piece is there already.' },
  ],
  limits: [
    { is: 'The board has 1 to 1,000,000,000 rows and as many columns', so: 'That makes up to a billion times a billion fields. No search can look at them, but you can calculate with the numbers.', met: ({ size }) => size === 1 || size === 1000000000 },
    { is: 'Rows and columns from 0 to `size - 1`', so: 'The colour of a field depends on row plus column. This sum stays below 2,000,000,000 and fits into 32 bits.' },
  ],
  hints: [
    'Only two numbers matter for king and rook: how many rows and how many columns lie between the two fields.',
    'A slanting move of the king changes row and column at the same time. How often can that help?',
    'A move of the bishop changes row and column by the same number. What does this mean for row plus column?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'the board, with the moves numbered' } },
    *steps({ size, start, goal }) {
      const draw = (says, walk, vars = {}) => ({ say: says, vars, board: board(size, [[start, 'A'], [goal, 'B'], ...walk.slice(1, -1).map((cell, i) => [cell, i + 1])].reverse(), { now: [start], good: [goal], pair: walk.slice(1, -1) }) })
      yield draw('A board with 7 rows and 7 columns. A piece stands on A, the field (5, 1), and should get to B, the field (1, 3).', [])
      yield draw('The king goes one field at a time. Two of its moves are slanting, and with the fourth one it is there.', stops('king', size, start, goal), { king: 4 })
      yield draw('The rook moves along the row first and then along the column.', stops('rook', size, start, goal), { king: 4, rook: 2 })
      yield draw('The bishop moves along one diagonal and then along another.', stops('bishop', size, start, goal), { king: 4, rook: 2, bishop: 2 })
    },
  },
  hidden: [
    { name: 'A board with one field', in: { size: 1, start: [0, 0], goal: [0, 0] }, breaks: 'Counting a move although there is nowhere to go. All three numbers are 0.', catches: ['Gives the rook two moves every time'] },
    { name: 'Already there', in: { size: 6, start: [2, 4], goal: [2, 4] }, breaks: 'Saying that the bishop needs one move, because the fields lie on the same diagonal.', catches: ['Forgets that the bishop is there already'] },
    { name: 'Along a diagonal', in: { size: 6, start: [1, 4], goal: [4, 1] }, breaks: 'Letting the king walk round the corner with 6 moves. Slanting, he needs 3, and the bishop needs one.', catches: ['Walks the king round the corner'] },
    { name: 'Two fields along a row', in: { size: 5, start: [0, 1], goal: [0, 3] }, breaks: 'Believing that the bishop can only get to fields on its own two diagonals. It turns at (1, 2).', catches: ['Lets the bishop move only once', 'Gives the rook two moves every time'] },
    { name: 'From corner to corner beside', in: { size: 5, start: [4, 0], goal: [4, 4] }, breaks: 'Turning outside the board. The bishop has to turn at (2, 2), since there is no row 6.', catches: ['Lets the bishop move only once'] },
    { name: 'The other colour', in: { size: 6, start: [0, 0], goal: [5, 2] }, breaks: 'Giving the bishop two moves for everything that is not on its diagonal. 0 + 0 is even and 5 + 2 is odd.', catches: ['Forgets the colours'] },
    { name: 'One step down', in: { size: 2, start: [0, 1], goal: [1, 1] }, breaks: 'Mixing up rows and columns, or taking the smaller of the two distances for the king. That would be 0 here.', catches: ['Takes the shorter side for the king'] },
    { name: 'Thirty rows', size: 30, make: (r, n) => ({ size: n, start: [n - 1, 2], goal: [4, 17] }), breaks: 'Being right only on the board with 8 rows that everybody knows.' },
    { name: 'Largest board, by chance', size: 1000000000, make: 'random', breaks: 'Searching in rings. After one move the rook can already stand on two billion fields.', catches: ['rings'] },
    { name: 'Largest board, from corner to corner', size: 1000000000, make: 'worst', breaks: 'Searching in rings, or walking field by field. The king alone needs 999,999,999 moves.', catches: ['rings'] },
    { name: 'Largest board, next door', size: 1000000000, make: (r, n) => ({ size: n, start: [n - 1, n - 2], goal: [n - 1, n - 1] }), breaks: 'Searching for the bishop until every field of its colour has been seen, only to say -1.', catches: ['rings'] },
  ],
  random(r, n) {
    if (n) return chance(r, n)
    const x = chance(r, r.int(1, 7))
    return r.chance(0.15) ? { ...x, goal: [...x.start] } : x
  },
  worst: (n) => ({ size: n, start: [0, 0], goal: [n - 1, n - 1] }),

  approaches: [
    {
      id: 'rings',
      name: 'Search in rings for each piece',
      time: 'O(s³)', space: 'O(s²)', growth: false,
      cost: 's is the number of rows. The board has s² fields, and from each of them rook and bishop can go to as many as 2s others. With 30 rows this is nothing, with a billion rows not even the fields can be noted.',
      idea: [
        'Every field is a point, and every move is a road of length 1. So a search in rings finds the fewest moves: first all fields that one move reaches, then all new ones that a second move reaches, and so on.',
        'The three pieces differ only in their directions and in how far they go. So one function is enough. It says -1 when nothing new is found and the goal was never seen.',
      ],
      right: 'The ring of a field is the fewest number of moves to it, because every field in ring k was reached from ring k − 1, and none of them was seen in an earlier ring.',
      use: 'When other pieces stand in the way. Then no formula helps, and the board is usually small.',
      views: { board: { type: 'grid', label: 'fewest moves to each field' }, answer: { type: 'row', label: 'king, rook, bishop' } },
      *steps({ size, start, goal }) {
        const answer = [], draw = (at, says, vars, seen, tone, last = {}) => ({ at, say: says, vars, board: board(size, seen, tone), answer: { cells: range(0, 3).map((i) => answer[i] ?? ''), tone: last } })
        for (const [name, directions, reach] of PIECES) {
          let ring = [start], seen = [[start, 0]], k = 0
          const known = (cell) => seen.some(([x]) => same(x, cell))
          yield draw('ring', `The ${name} begins on ${say(start)}, with 0 moves.`, { piece: name }, seen, { now: [start], good: same(start, goal) ? [] : [goal] })
          while (ring.length && !known(goal)) {
            const next = []
            for (const cell of ring) for (const x of onward(size, cell, directions, reach)) if (!known(x)) { seen.push([x, k + 1]); next.push(x) }
            ring = next
            if (!ring.length) break
            k++
            yield draw('next', `Ring ${k}: the ${name} gets to ${ring.length === 1 ? 'one new field' : `${ring.length} new fields`} with ${moves(k)}${known(goal) ? ', and the goal is one of them' : ''}.`, { piece: name, moves: k }, seen, { now: ring.filter((x) => !same(x, goal)), good: [goal] })
          }
          answer.push(known(goal) ? k : -1)
          yield draw(known(goal) ? 'found' : 'never', known(goal) ? `The ${name} needs ${moves(k)} to ${say(goal)}.` : `There are no new fields any more, and ${say(goal)} was never seen. The ${name} gets -1.`, { piece: name }, seen, known(goal) ? { good: [goal] } : { bad: [goal] }, { now: [answer.length - 1] })
        }
        return answer
      },
      code: {
        python: `
def fewest_moves(size, start, goal):
    straight = [(-1, 0), (1, 0), (0, -1), (0, 1)]
    slanting = [(-1, -1), (-1, 1), (1, -1), (1, 1)]

    def search(directions, reach):
        moves = {(start[0], start[1]): 0}            #@ ring
        ring = [(start[0], start[1])]                #@ ring
        for row, col in ring:
            if row == goal[0] and col == goal[1]:
                return moves[row, col]               #@ found
            for down, right in directions:
                r, c, steps = row + down, col + right, 1
                while steps <= reach and 0 <= r < size and 0 <= c < size:
                    if (r, c) not in moves:
                        moves[r, c] = moves[row, col] + 1      #@ next
                        ring.append((r, c))          #@ next
                    r, c, steps = r + down, c + right, steps + 1
        return -1                                    #@ never

    return [search(straight + slanting, 1), search(straight, size), search(slanting, size)]
`,
        js: `
function fewestMoves(size, start, goal) {
  const straight = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const slanting = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  function search(directions, reach) {
    const moves = new Map([[String(start), 0]]), ring = [start];         //@ ring
    for (const [row, col] of ring) {
      const sofar = moves.get(String([row, col]));
      if (row === goal[0] && col === goal[1]) return sofar;        //@ found
      for (const [down, right] of directions) {
        let r = row + down, c = col + right;
        for (let steps = 1; steps <= reach; steps++) {
          if (r < 0 || c < 0 || r >= size || c >= size) break;
          const field = String([r, c]);
          if (!moves.has(field)) {
            moves.set(field, sofar + 1);             //@ next
            ring.push([r, c]);                       //@ next
          }
          r += down;
          c += right;
        }
      }
    }
    return -1;                                       //@ never
  }

  const both = [...straight, ...slanting];
  return [search(both, 1), search(straight, size), search(slanting, size)];
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[][] STRAIGHT = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
  static final int[][] SLANTING = {{-1, -1}, {-1, 1}, {1, -1}, {1, 1}};
  static final int[][] BOTH = {
      {-1, 0}, {1, 0}, {0, -1}, {0, 1}, {-1, -1}, {-1, 1}, {1, -1}, {1, 1}};

  static int search(int size, int[] start, int[] goal, int[][] directions, int reach) {
    Map<Long, Integer> moves = new HashMap<>();
    Deque<int[]> ring = new ArrayDeque<>();
    moves.put((long) start[0] * size + start[1], 0);   //@ ring
    ring.add(start);                                  //@ ring
    while (!ring.isEmpty()) {
      int[] field = ring.poll();
      int sofar = moves.get((long) field[0] * size + field[1]);
      if (field[0] == goal[0] && field[1] == goal[1]) return sofar;        //@ found
      for (int[] step : directions) {
        int r = field[0] + step[0], c = field[1] + step[1];
        for (int k = 1; k <= reach && r >= 0 && c >= 0 && r < size && c < size; k++) {
          if (!moves.containsKey((long) r * size + c)) {
            moves.put((long) r * size + c, sofar + 1);         //@ next
            ring.add(new int[] {r, c});              //@ next
          }
          r += step[0];
          c += step[1];
        }
      }
    }
    return -1;                                       //@ never
  }

  static int[] fewestMoves(int size, int[] start, int[] goal) {
    int king = search(size, start, goal, BOTH, 1);
    int rook = search(size, start, goal, STRAIGHT, size);
    int bishop = search(size, start, goal, SLANTING, size);
    return new int[] {king, rook, bishop};
  }
}
`,
        cpp: `
#include <map>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

using Field = pair<int, int>;
const vector<Field> STRAIGHT = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
const vector<Field> SLANTING = {{-1, -1}, {-1, 1}, {1, -1}, {1, 1}};
const vector<Field> BOTH = {
    {-1, 0}, {1, 0}, {0, -1}, {0, 1}, {-1, -1}, {-1, 1}, {1, -1}, {1, 1}};

int search(int size, Field start, Field goal, const vector<Field>& directions, int reach) {
  map<Field, int> moves;
  queue<Field> ring;
  moves[start] = 0;                                   //@ ring
  ring.push(start);                                   //@ ring
  while (!ring.empty()) {
    Field field = ring.front();
    ring.pop();
    int sofar = moves[field];
    if (field == goal) return sofar;                   //@ found
    for (auto [down, right] : directions) {
      int r = field.first + down, c = field.second + right;
      for (int k = 1; k <= reach && r >= 0 && c >= 0 && r < size && c < size; k++) {
        if (!moves.count({r, c})) {
          moves[{r, c}] = sofar + 1;                 //@ next
          ring.push({r, c});                         //@ next
        }
        r += down;
        c += right;
      }
    }
  }
  return -1;                                         //@ never
}

vector<int> fewestMoves(int size, const vector<int>& start, const vector<int>& goal) {
  Field a = {start[0], start[1]}, b = {goal[0], goal[1]};
  return {search(size, a, b, BOTH, 1), search(size, a, b, STRAIGHT, size),
          search(size, a, b, SLANTING, size)};
}
`,
      },
    },
    {
      id: 'distances',
      name: 'Two distances and the colour',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two subtractions and a few comparisons, no matter whether the board has 8 rows or a billion.',
      idea: [
        'Count how many rows and how many columns lie between the fields: `down` and `right`. A slanting move of the king makes both smaller at once, until one of them is 0. So he needs as many moves as the **larger** of the two.',
        'The rook needs one move if the row is wrong and one more if the column is wrong.',
        'Row plus column tells the colour of a field: even or odd. A bishop never changes it, so on the other colour the answer is -1. On the same colour it needs no move if it is there, one if `down` equals `right`, and two otherwise.',
      ],
      right: [
        'The king changes row and column by at most one per move, so he cannot be faster than the larger distance. A move of the rook corrects only one of the two, so it cannot be faster either.',
        'Why are two moves always enough for the bishop? Say `right` is larger than `down`, and `k` is half of the difference. It can turn k rows above the upper field or k rows below the lower one. Above and below there are at least `right - down` rows together, because the board is as high as it is wide. So one of the two turns lies on the board.',
      ],
      use: 'On empty boards and grids. The distance of the king is also a good estimate for a search on a map where slanting steps are allowed.',
      views: { board: { type: 'grid', label: 'the stops of the piece' }, answer: { type: 'row', label: 'king, rook, bishop' } },
      *steps({ size, start, goal }) {
        const down = Math.abs(start[0] - goal[0]), right = Math.abs(start[1] - goal[1]), answer = []
        const draw = (at, says, walk, last = {}, tone = {}) => ({ at, say: says, vars: { down, right }, board: board(size, walk.map((cell, i) => [cell, i]), { now: [start], good: same(start, goal) ? [] : [goal], pair: walk.slice(1, -1), ...tone }), answer: { cells: range(0, 3).map((i) => answer[i] ?? ''), tone: last } })
        yield draw('far', `From ${say(start)} to ${say(goal)}: ${down} ${down === 1 ? 'row' : 'rows'} and ${right} ${right === 1 ? 'column' : 'columns'}.`, [])
        answer.push(Math.max(down, right))
        const slant = Math.min(down, right)
        yield draw('king', slant ? `The king: ${slant} slanting ${slant === 1 ? 'move makes' : 'moves make'} both smaller, and ${answer[0] - slant} straight ${answer[0] - slant === 1 ? 'one remains' : 'ones remain'}. That is the larger distance, ${answer[0]}.` : `The king: nothing to gain from slanting moves. The larger distance is ${answer[0]}.`, stops('king', size, start, goal), { now: [0] })
        answer.push((down > 0 ? 1 : 0) + (right > 0 ? 1 : 0))
        yield draw('rook', `The rook: the row is ${down ? 'wrong' : 'right'} and the column is ${right ? 'wrong' : 'right'}. That makes ${moves(answer[1])}.`, stops('rook', size, start, goal), { now: [1] })
        const odd = (down + right) % 2 === 1
        answer.push(odd ? -1 : down === 0 && right === 0 ? 0 : down === right ? 1 : 2)
        yield odd
          ? draw('colour', `The bishop: ${down} + ${right} is odd, so the fields have different colours. It never gets there.`, [], { now: [2] }, { good: [], bad: [goal] })
          : draw(answer[2] === 0 ? 'here' : answer[2] === 1 ? 'one' : 'two', `The bishop: ${down} + ${right} is even, so the colour is right. ${answer[2] === 0 ? 'It is there already.' : answer[2] === 1 ? 'Both distances are equal, so one move is enough.' : `The distances differ, so it turns once, at ${say(stops('bishop', size, start, goal)[1])}.`}`, stops('bishop', size, start, goal), { now: [2] })
        yield draw('end', `King ${answer[0]}, rook ${answer[1]}, bishop ${answer[2]}.`, [], { good: [0, 1, 2] })
        return answer
      },
      code: {
        python: `
def fewest_moves(size, start, goal):
    down = abs(start[0] - goal[0])                     #@ far
    right = abs(start[1] - goal[1])                    #@ far
    king = max(down, right)                          #@ king
    rook = (1 if down else 0) + (1 if right else 0)  #@ rook
    if (down + right) % 2 == 1:
        bishop = -1                                  #@ colour
    elif down == 0 and right == 0:
        bishop = 0                                   #@ here
    elif down == right:
        bishop = 1                                   #@ one
    else:
        bishop = 2                                   #@ two
    return [king, rook, bishop]                      #@ end
`,
        js: `
function fewestMoves(size, start, goal) {
  const down = Math.abs(start[0] - goal[0]);            //@ far
  const right = Math.abs(start[1] - goal[1]);           //@ far
  const king = Math.max(down, right);                //@ king
  const rook = (down ? 1 : 0) + (right ? 1 : 0);     //@ rook
  let bishop;
  if ((down + right) % 2 === 1) {
    bishop = -1;                                     //@ colour
  } else if (down === 0 && right === 0) {
    bishop = 0;                                      //@ here
  } else if (down === right) {
    bishop = 1;                                      //@ one
  } else {
    bishop = 2;                                      //@ two
  }
  return [king, rook, bishop];                       //@ end
}
`,
        java: `
class Solution {
  static int[] fewestMoves(int size, int[] start, int[] goal) {
    int down = Math.abs(start[0] - goal[0]);            //@ far
    int right = Math.abs(start[1] - goal[1]);           //@ far
    int king = Math.max(down, right);                //@ king
    int rook = (down > 0 ? 1 : 0) + (right > 0 ? 1 : 0);       //@ rook
    int bishop;
    if ((down + right) % 2 == 1) {
      bishop = -1;                                   //@ colour
    } else if (down == 0 && right == 0) {
      bishop = 0;                                    //@ here
    } else if (down == right) {
      bishop = 1;                                    //@ one
    } else {
      bishop = 2;                                    //@ two
    }
    return new int[] {king, rook, bishop};           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> fewestMoves(int size, const vector<int>& start, const vector<int>& goal) {
  int down = abs(start[0] - goal[0]);                   //@ far
  int right = abs(start[1] - goal[1]);                  //@ far
  int king = max(down, right);                       //@ king
  int rook = (down > 0 ? 1 : 0) + (right > 0 ? 1 : 0);         //@ rook
  int bishop;
  if ((down + right) % 2 == 1) {
    bishop = -1;                                     //@ colour
  } else if (down == 0 && right == 0) {
    bishop = 0;                                      //@ here
  } else if (down == right) {
    bishop = 1;                                      //@ one
  } else {
    bishop = 2;                                      //@ two
  }
  return {king, rook, bishop};                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Walks the king round the corner', js: changed({ king: 'down + right' }) },
    { name: 'Takes the shorter side for the king', js: changed({ king: 'Math.min(down, right)' }) },
    { name: 'Gives the rook two moves every time', js: changed({ rook: '2' }) },
    { name: 'Lets the bishop move only once', js: changed({ bishop: 'down !== right ? -1 : down === 0 ? 0 : 1' }) },
    { name: 'Forgets the colours', js: changed({ bishop: 'down === 0 && right === 0 ? 0 : down === right ? 1 : 2' }) },
    { name: 'Forgets that the bishop is there already', js: changed({ bishop: '(down + right) % 2 ? -1 : down === right ? 1 : 2' }) },
  ],
  mistakes: [
    { title: 'Adding rows and columns for the king', text: 'That is the distance for somebody who walks along streets. The king may go slantwise, and then one move does the work of two.', wrong: 'Walks the king round the corner', shows: { size: 4, start: [0, 0], goal: [2, 1] } },
    { title: 'Counting the rook with a fixed 2', text: 'Two moves are the most it ever needs. In the same row or the same column it is one, and on the same field none.', wrong: 'Gives the rook two moves every time', shows: { size: 4, start: [1, 0], goal: [1, 3] } },
    { title: 'Believing the bishop has only one diagonal', text: 'After its first move it can turn into the other direction. So it gets to every field of its colour, just not in one move.', wrong: 'Lets the bishop move only once', shows: { size: 4, start: [0, 0], goal: [2, 0] } },
    { title: 'Forgetting the other colour', text: 'Each slanting move changes row and column by the same number, so row plus column stays even or stays odd. Half of the board is out of reach for ever.', wrong: 'Forgets the colours', shows: { size: 4, start: [0, 0], goal: [1, 2] } },
  ],
  questions: [
    { q: 'And the queen?', a: 'She moves like a rook or like a bishop. So she needs no move on the same field, one if the row, the column or the diagonal is the same, and two otherwise.' },
    { q: 'Is there a formula for the knight as well?', a: 'Yes, but it has a few exceptions close to the start and in the corners. For one question on a normal board a search in rings is easier to get right.' },
    { q: 'Does the rule for the bishop hold on a board that is not square?', a: 'No. On a board with a single row a bishop cannot move at all, and on a long narrow one it has to turn many times. The proof needs as many rows as columns.' },
  ],
  related: ['search-with-a-sense-of-direction', 'knight-visits-every-field', 'largest-distance-walking-along-streets', 'one-step-of-the-widening-circle'],
}
