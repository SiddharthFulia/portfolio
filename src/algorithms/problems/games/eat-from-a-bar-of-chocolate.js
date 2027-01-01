const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const either = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} or ${xs.at(-1)}`)
// A shape is the list of its row lengths, from the top
const bitten = (shape, r, c) => shape.map((x, i) => (i < r ? x : Math.min(x, c))).filter(Boolean)
const bitesOf = (shape) => shape.flatMap((x, r) => upTo(x).map((c) => [r, c])).slice(1)
const name = (shape) => shape.join('-')
const at = ([r, c]) => `row ${r}, column ${c}`
const whole = (rows, columns) => Array(rows).fill(columns)
const eaten = (shape, [r, c]) => shape.flatMap((x, i) => (i < r ? [] : upTo(x).filter((j) => j >= c).map((j) => [i, j])))
const allOf = (shape) => shape.flatMap((x, i) => upTo(x).map((j) => [i, j]))
const inRows = (shape) => (shape.length === 1 ? `a row of ${shape[0]}` : `rows of ${shape.slice(0, -1).join(', ')} and ${shape.at(-1)}`)
const pair = (bite) => `[${bite.join(', ')}]`
// Pieces that are eaten and not marked in this step are drawn faintly
const board = (rows, columns, shape, marks = {}) => {
  const marked = new Set(Object.values(marks).flat().map(String)), gone = upTo(rows).flatMap((i) => upTo(columns).filter((j) => j >= (shape[i] ?? 0) && !marked.has(`${i},${j}`)).map((j) => [i, j]))
  return cellsOf(rows, columns, shape, gone.length ? { ...marks, gone: [...(marks.gone ?? []), ...gone] } : marks)
}
const cellsOf = (rows, columns, shape, tone) => ({ top: upTo(columns).map(String), left: upTo(rows).map(String), rows: upTo(rows).map((i) => upTo(columns).map((j) => (j >= (shape[i] ?? 0) ? '' : i + j ? '■' : 'M'))), tone })
const WINS = new Map()
function winsFrom(shape) {
  const key = name(shape)
  if (!WINS.has(key)) WINS.set(key, bitesOf(shape).some(([r, c]) => !winsFrom(bitten(shape, r, c))))
  return WINS.get(key)
}
const goodBite = (shape) => bitesOf(shape).find(([r, c]) => !winsFrom(bitten(shape, r, c)))
const what = (shape) => (shape.length === 1 ? (shape[0] === 1 ? 'Only the mustard' : 'One row') : shape[0] === 1 ? 'One column' : shape[0] === shape.at(-1) ? 'A smaller bar' : null)

export default {
  rank: 778,
  title: 'Eat from a bar of chocolate',
  known: ['Chomp'],
  also: ['strategy stealing', 'poisoned chocolate', 'game on a staircase shape', 'winning first move', 'who gets the bad piece'],
  level: 'hard',
  tags: ['game theory', 'recursion', 'memoization', 'dynamic programming'],
  topics: ['arrays'],
  about: 'A bite takes a piece with all that lies to the right of it and below. The top left piece has mustard in it. Which first bite wins?',
  task: [
    'A grandfather brings a bar of chocolate with `rows` rows and `columns` columns. With a grin he says that there is mustard in the piece at the top left.',
    'His two grandchildren eat in turn. A bite is made at any piece that is still there. It takes this piece **and everything to the right of it and below it**, in all the rows further down as well. Whoever is left with nothing but the mustard piece has to eat it and loses.',
    'Return the first bite `[row, column]` with which the one who begins can force the win, however well the other one plays. Both are counted from 0, and the mustard is at `[0, 0]`. For all bars of this size there is exactly one such bite.',
  ],
  call: {
    name: 'firstBite',
    takes: {
      rows: { type: 'int', label: 'Rows', min: 1, max: 8, most: 4 },
      columns: { type: 'int', label: 'Columns', min: 1, max: 8, most: 4 },
    },
    gives: 'int[]',
    valid: ({ rows, columns }) => (rows * columns > 1 ? undefined : 'A bar of a single piece is only the mustard. Give it at least two pieces.'),
  },
  examples: [
    { in: { rows: 3, columns: 3 }, out: [1, 1], why: 'The top row and the left column are left, like two arms of the same length. Whatever is eaten from one arm, you eat from the other. In the end only the mustard is left.' },
    { in: { rows: 2, columns: 4 }, out: [1, 3], why: 'Only one piece goes, and rows of 4 and 3 are left. After each bite of the other one you can make the lower row shorter by one again.' },
    { in: { rows: 1, columns: 3 }, out: [0, 1], why: 'With a single row you take everything except the mustard.' },
    { in: { rows: 4, columns: 3 }, out: [2, 1], why: 'Rows of 3, 3, 1 and 1 are left. There is no rule for this that you could see at once, it has to be tried.' },
  ],
  limits: [
    { is: '1 to 8 rows and columns, at least two pieces', so: 'A bar of 64 pieces can be eaten in more ways than any computer can try. But how many different shapes can be left on the way?' },
  ],
  hints: [
    'What does the chocolate look like after some bites? Compare the length of each row with the row above it.',
    'The same rest can come up after very different bites. Write down for each shape whether the one to bite there wins.',
    'Say the one who begins eats only the piece at the bottom right, and the other one has a good answer to it. What would have happened with this answer as the first bite?',
  ],
  asks: {
    views: { bar: { type: 'grid', label: 'the bar, M is the piece with mustard' } },
    *steps({ rows, columns }) {
      const full = whole(rows, columns), draw = (say, shape = full, tone = {}) => ({ say, bar: board(rows, columns, shape, tone) })
      yield draw('A bar with 3 rows and 3 columns. There is mustard in the piece at the top left. Two children eat in turn.')
      yield draw('A bite at row 1, column 2 takes this piece and all to the right and below. Here that is one piece more.', bitten(full, 1, 2), { now: eaten(full, [1, 2]) })
      yield draw('A bite at row 0, column 1 would take six pieces.', bitten(full, 0, 1), { now: eaten(full, [0, 1]) })
      yield draw('Whoever has only the mustard left has lost.', [1], { bad: [[0, 0]] })
      yield draw('Look for the first bite after which the other one cannot win any more. Here it is the one at row 1, column 1, so return [1, 1].', bitten(full, 1, 1), { good: eaten(full, [1, 1]) })
    },
  },
  cases: [
    { name: 'Two pieces side by side', in: { rows: 1, columns: 2 } },
    { name: 'Two pieces, one below the other', in: { rows: 2, columns: 1 } },
    { name: 'A long row', in: { rows: 1, columns: 8 } },
    { name: 'A long column', in: { rows: 7, columns: 1 } },
    { name: 'Two short rows', in: { rows: 2, columns: 2 } },
    { name: 'Six rows of two pieces', in: { rows: 6, columns: 2 } },
    { name: 'Three rows of four', in: { rows: 3, columns: 4 } },
    { name: 'Three rows of five', in: { rows: 3, columns: 5 } },
    { name: 'Four rows of five', in: { rows: 4, columns: 5 } },
    { name: 'Five rows of three', in: { rows: 5, columns: 3 } },
  ],
  large: [6, 8],
  random(r, n = 4) {
    const least = n > 4 ? n - 2 : 1, rows = r.int(least, n), columns = r.int(least, n)
    return rows * columns > 1 ? { rows, columns } : { rows: 2, columns: 3 }
  },
  worst: (n) => ({ rows: Math.max(1, n - 1), columns: n }),

  approaches: [
    {
      id: 'every-bite-to-the-end',
      name: 'Try every bite to the end',
      time: 'O(p!)', space: 'O(p · r)', growth: false,
      cost: 'p is the number of pieces, r the number of rows. The first bite has up to p - 1 choices, the next one fewer, and so on. For 3 by 3 that makes 77 rests to look at, for 3 by 5 almost 20,000.',
      idea: [
        'Call a rest **lost** if the one who has to bite there loses against good play. If only the mustard is left, that is certain: this rest is lost.',
        'For any other rest try all bites. If one of them leaves a lost rest, it is a good bite, because the other one has to go on from there. If every bite leaves a rest where the other one wins, you are the one who has lost.',
        'Do this with the whole bar, and return the first bite that leaves a lost rest.',
      ],
      right: 'Each bite makes the bar smaller, so every line of bites ends at the mustard. There the answer is known, and from there it goes back up, bite by bite. Since both children try everything, no good answer is overlooked.',
      use: 'For bars with up to about 15 pieces.',
      views: { bar: { type: 'grid', label: 'your bite, then the answer to it' } },
      *steps({ rows, columns }) {
        const full = whole(rows, columns), draw = (marks, say, shape = full, tone = {}) => ({ at: marks, say, bar: board(rows, columns, shape, tone) })
        yield draw([], 'Try each first bite, and look for a good answer to it. You need a bite to which there is none.')
        yield draw('lost', 'The end is clear: if only the mustard is left, the one who has the turn has lost.', [1], { bad: [[0, 0]] })
        for (const bite of bitesOf(full)) {
          const rest = bitten(full, ...bite)
          if (!winsFrom(rest)) {
            const arms = rest[0] === rest.length && rest.slice(1).every((x) => x === 1)
            yield draw(arms && rest.length > 1 ? 'try' : ['try', 'end'], rest.length === 1 && rest[0] === 1
              ? `You bite at ${at(bite)}. Only the mustard is left for the other one, so you win: return ${pair(bite)}.`
              : arms ? `You bite at ${at(bite)}. The top row and the left column are left, two arms of the same length.`
              : `You bite at ${at(bite)}. That leaves ${inRows(rest)}, and there every bite of the other one has a good answer. So return ${pair(bite)}.`, rest, { good: eaten(full, bite) })
            if (arms && rest.length > 1) {
              const last = rest.length - 1
              yield draw('try', `If the other one eats from the top row, you eat as much from the left column, and the other way round. So the arms stay equal.`, bitten(bitten(rest, 0, last), last, 0), { pair: [[0, last]], now: [[last, 0]] })
              yield draw('end', `At last both arms are gone, and the mustard is left for the other one. So this bite wins: return ${pair(bite)}.`, [1], { good: [[0, 0]] })
            }
            return bite
          }
          const answer = goodBite(rest), end = bitten(rest, ...answer), done = name(end) === '1'
          yield draw('try', `You bite at ${at(bite)}. ${what(rest) ? `${what(rest)} is left. ` : ''}The other one bites at ${at(answer)}${done ? ', and you get the mustard.' : `. That leaves ${inRows(end)}, and each of your bites has a good answer.`}`, end, { now: eaten(full, bite), pair: eaten(rest, answer) })
        }
      },
      code: {
        python: `
def first_bite(rows, columns):
    def rest_after(shape, row, column):
        cut = [min(x, column) for x in shape[row:]]
        return shape[:row] + [x for x in cut if x > 0]

    def good_bite(shape):
        for row in range(len(shape)):
            for column in range(shape[row]):
                if row == 0 and column == 0:
                    continue                                       # the mustard
                if good_bite(rest_after(shape, row, column)) is None:  #@ try
                    return [row, column]                           #@ end
        return None                                                #@ lost

    return good_bite([columns] * rows)
`,
        js: `
function firstBite(rows, columns) {
  function restAfter(shape, row, column) {
    const cut = shape.slice(row).map((x) => Math.min(x, column));
    return [...shape.slice(0, row), ...cut.filter((x) => x > 0)];
  }

  function goodBite(shape) {
    for (let row = 0; row < shape.length; row++) {
      for (let column = 0; column < shape[row]; column++) {
        if (row === 0 && column === 0) continue;                   // the mustard
        const rest = restAfter(shape, row, column);                //@ try
        if (goodBite(rest) === null) return [row, column];         //@ end
      }
    }
    return null;                                                   //@ lost
  }

  return goodBite(Array(rows).fill(columns));
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] firstBite(int rows, int columns) {
    int[] bar = new int[rows];
    Arrays.fill(bar, columns);
    return goodBite(bar);
  }

  static int[] restAfter(int[] shape, int row, int column) {
    int[] rest = shape.clone();
    for (int i = row; i < rest.length; i++) rest[i] = Math.min(rest[i], column);
    return Arrays.stream(rest).filter(x -> x > 0).toArray();
  }

  static int[] goodBite(int[] shape) {
    for (int row = 0; row < shape.length; row++) {
      for (int column = 0; column < shape[row]; column++) {
        if (row == 0 && column == 0) continue;                     // the mustard
        int[] rest = restAfter(shape, row, column);                //@ try
        if (goodBite(rest) == null) return new int[] {row, column};  //@ end
      }
    }
    return null;                                                   //@ lost
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> restAfter(vector<int> shape, int row, int column) {
  for (int i = row; i < (int)shape.size(); i++) shape[i] = min(shape[i], column);
  while (shape.back() == 0) shape.pop_back();
  return shape;
}

// The good bite, or an empty list if there is none
vector<int> goodBite(const vector<int>& shape) {
  for (int row = 0; row < (int)shape.size(); row++) {
    for (int column = 0; column < shape[row]; column++) {
      if (row == 0 && column == 0) continue;                       // the mustard
      vector<int> rest = restAfter(shape, row, column);            //@ try
      if (goodBite(rest).empty()) return {row, column};            //@ end
    }
  }
  return {};                                                       //@ lost
}

vector<int> firstBite(int rows, int columns) {
  return goodBite(vector<int>(rows, columns));
}
`,
      },
    },
    {
      id: 'remember-each-shape',
      name: 'Remember each shape',
      time: 'O(s · p · r)', space: 'O(s · r)', growth: false,
      cost: 's is the number of shapes, p the number of pieces, r the number of rows. For 8 by 8 there are at most 12,869 shapes. Each one is judged once, with up to p bites.',
      idea: [
        'Look at what a bite leaves. From the bitten row on, nothing remains further to the right. So no row is ever longer than the one above it: the rest is always a **staircase**. The lengths of the rows are enough to write it down, `3-1-1` for example.',
        'How many staircases are there? Walk along the edge of the rest, from the bottom left corner of the bar to the top right one. For 3 by 3 that is always 3 steps up and 3 steps to the right, in some order. There are 20 such walks, and the one where nothing is left does not count. So only 19 shapes.',
        'The same shape comes up after many different bites. Write down once whether it is won or lost, and look it up from then on.',
      ],
      right: 'Whether a rest is won depends only on its shape. It does not matter who ate what before, and in which order. So one entry for each shape is enough, and it never changes.',
      use: 'For all bars up to 8 by 8, and for every game in which the same position is reached in many ways.',
      views: { bar: { type: 'grid', label: 'the shape that is judged' }, known: { type: 'grid', label: 'shapes in the list, red ones are lost' } },
      *steps({ rows, columns }) {
        const full = whole(rows, columns), order = [], seen = new Set()
        const judge = (shape) => {
          if (seen.has(name(shape))) return
          seen.add(name(shape))
          let bite = null
          for (const b of bitesOf(shape)) { judge(bitten(shape, ...b)); if (!winsFrom(bitten(shape, ...b))) { bite = b; break } }
          order.push([shape, bite])
        }
        judge(full)
        const last = order.pop(), wide = rows > 3 ? 5 : 6, high = Math.max(1, Math.ceil(order.length / wide)), list = []
        const draw = (marks, say, shape, tone = {}, fresh) => ({
          at: marks, say, bar: board(rows, columns, shape, tone),
          known: { rows: upTo(high).map((i) => upTo(wide).map((j) => (list[i * wide + j] ? name(list[i * wide + j][0]) : ''))), tone: { bad: list.flatMap(([, b], i) => (b ? [] : [[Math.floor(i / wide), i % wide]])), ...(fresh ? { now: [[Math.floor((list.length - 1) / wide), (list.length - 1) % wide]].filter(() => list.at(-1)[1]) } : {}) } },
        })
        yield draw('start', `Write a shape as the lengths of its rows. The whole bar is ${name(full)}. To judge it, the shapes that can be left have to be judged first, down to the smallest.`, full)
        let lost = 0, won = 0
        for (const [shape, bite] of order) {
          list.push([shape, bite])
          if (name(shape) === '1') { yield draw('lost', '1: only the mustard is left. Whoever has the turn has lost.', shape, { bad: [[0, 0]] }, true); continue }
          if (bite) {
            const rest = name(bitten(shape, ...bite))
            yield draw(['try', 'won'], won++ ? `${name(shape)}: a bite at ${at(bite)} leaves ${rest}, a lost one. So it is won.` : `${name(shape)}: a bite at ${at(bite)} leaves ${rest}, and that is lost for the other one. So ${name(shape)} is won, and goes into the list.`, bitten(shape, ...bite), { now: eaten(shape, bite) }, true)
          } else {
            const rests = [...new Set(bitesOf(shape).map((b) => name(bitten(shape, ...b))))]
            const all = rests.length < 7 ? `: ${either(rests)}` : ''
            yield draw(['look', 'lost'], lost++ ? `${name(shape)}: every bite leaves a shape that is won${all}. So it is lost.` : `${name(shape)}: every bite leaves a shape that the list has as won${all}. The other one wins there, so ${name(shape)} is lost.`, shape, { bad: allOf(shape) }, true)
          }
        }
        yield draw(['try', 'end'], `Back to the whole bar. A bite at ${at(last[1])} leaves ${name(bitten(full, ...last[1]))}, which is lost for the other one. So return ${pair(last[1])}. Only ${list.length} shape${list.length > 1 ? 's' : ''} had to be judged.`, bitten(full, ...last[1]), { good: eaten(full, last[1]) })
        return last[1]
      },
      code: {
        python: `
def first_bite(rows, columns):
    known = {}                                                     #@ start

    def rest_after(shape, row, column):
        cut = (min(x, column) for x in shape[row:])
        return shape[:row] + tuple(x for x in cut if x > 0)

    def good_bite(shape):
        if shape in known:                                         #@ look
            return known[shape]                                    #@ look
        for row in range(len(shape)):
            for column in range(shape[row]):
                if row == 0 and column == 0:
                    continue                                       # the mustard
                if good_bite(rest_after(shape, row, column)) is None:  #@ try
                    known[shape] = [row, column]                   #@ won
                    return known[shape]                            #@ won
        known[shape] = None                                        #@ lost
        return None                                                #@ lost

    return good_bite((columns,) * rows)                            #@ end
`,
        js: `
function firstBite(rows, columns) {
  const known = new Map();                                         //@ start

  function restAfter(shape, row, column) {
    const cut = shape.slice(row).map((x) => Math.min(x, column));
    return [...shape.slice(0, row), ...cut.filter((x) => x > 0)];
  }

  function goodBite(shape) {
    const key = shape.join("-");
    if (known.has(key)) return known.get(key);                     //@ look
    let good = null;
    for (let row = 0; row < shape.length && !good; row++) {
      for (let column = 0; column < shape[row] && !good; column++) {
        if (row === 0 && column === 0) continue;                   // the mustard
        const rest = restAfter(shape, row, column);                //@ try
        if (goodBite(rest) === null) good = [row, column];         //@ won
      }
    }
    known.set(key, good);                                          //@ won lost
    return good;                                                   //@ won lost
  }

  return goodBite(Array(rows).fill(columns));                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<String, int[]> known;

  static int[] firstBite(int rows, int columns) {
    known = new HashMap<>();                                       //@ start
    int[] bar = new int[rows];
    Arrays.fill(bar, columns);
    return goodBite(bar);                                          //@ end
  }

  static int[] restAfter(int[] shape, int row, int column) {
    int[] rest = shape.clone();
    for (int i = row; i < rest.length; i++) rest[i] = Math.min(rest[i], column);
    return Arrays.stream(rest).filter(x -> x > 0).toArray();
  }

  static int[] goodBite(int[] shape) {
    String key = Arrays.toString(shape);
    if (known.containsKey(key)) return known.get(key);             //@ look
    int[] good = null;
    for (int row = 0; row < shape.length && good == null; row++) {
      for (int column = 0; column < shape[row] && good == null; column++) {
        if (row == 0 && column == 0) continue;                     // the mustard
        int[] rest = restAfter(shape, row, column);                //@ try
        if (goodBite(rest) == null) good = new int[] {row, column};  //@ won
      }
    }
    known.put(key, good);                                          //@ won lost
    return good;                                                   //@ won lost
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

map<vector<int>, vector<int>> known;

vector<int> restAfter(vector<int> shape, int row, int column) {
  for (int i = row; i < (int)shape.size(); i++) shape[i] = min(shape[i], column);
  while (shape.back() == 0) shape.pop_back();
  return shape;
}

// The good bite, or an empty list if there is none
vector<int> goodBite(const vector<int>& shape) {
  if (known.count(shape)) return known[shape];                     //@ look
  vector<int> good;
  for (int row = 0; row < (int)shape.size() && good.empty(); row++) {
    for (int column = 0; column < shape[row] && good.empty(); column++) {
      if (row == 0 && column == 0) continue;                       // the mustard
      vector<int> rest = restAfter(shape, row, column);            //@ try
      if (goodBite(rest).empty()) good = {row, column};            //@ won
    }
  }
  known[shape] = good;                                             //@ won lost
  return good;                                                     //@ won lost
}

vector<int> firstBite(int rows, int columns) {
  known.clear();                                                   //@ start
  return goodBite(vector<int>(rows, columns));                     //@ end
}
`,
      },
    },
    {
      id: 'a-whole-bar-is-always-won',
      name: 'Use that a whole bar is always won',
      time: 'O(s · p · r)', space: 'O(s · r)', growth: false,
      cost: 's is the number of shapes, p the number of pieces, r the number of rows. In the worst case that is as much as before. But no whole bar has to be judged any more, and often far fewer shapes are left: 4 instead of 12 for 3 by 3.',
      idea: [
        'Here is a surprise: we can tell who wins without knowing a single good bite. Think of a whole bar, and **nibble only the piece at the bottom right**. If that wins, fine.',
        'If not, the other one has a good answer. But every bite takes the bottom right piece with it, since that lies to the right of everything and below everything. So you could have made the same bite yourself, right at the start, and exactly the same would be left.',
        'So the one who bites first at a whole bar always wins, unless it is only the mustard. That does not tell which bite is good, but it saves work. A bite in the top row or in the left column leaves a whole bar, only a smaller one. Such a bite is out at once.',
      ],
      right: 'Either the nibble is a good bite, or the answer to it is one. There is no third way, and in both cases the one who begins has a good bite. The thought needs a corner that every bite takes, so it holds for whole bars only. All other shapes are judged as before.',
      use: 'The shortest way to the answer here. The thought itself helps in other games: if an extra move can never hurt, the one who begins cannot lose.',
      views: { bar: { type: 'grid', label: 'the bar and what is bitten off' } },
      *steps({ rows, columns }) {
        const full = whole(rows, columns), corner = [rows - 1, columns - 1]
        const draw = (marks, say, shape, tone = {}) => ({ at: marks, say, bar: board(rows, columns, shape, tone) })
        yield draw([], 'First a thought, without trying anything. Say you nibble only the piece at the bottom right.', bitten(full, ...corner), { now: [corner] })
        const nibbled = bitten(full, ...corner)
        if (winsFrom(nibbled)) {
          const answer = goodBite(nibbled)
          yield draw([], `If the other one has a good answer to that, say at ${at(answer)}, you seem to be lost.`, bitten(nibbled, ...answer), { now: [corner], pair: eaten(nibbled, answer) })
          yield draw([], 'But this bite takes the corner too. So you could have made it yourself, as the first one. The same would be left, and the other one would have the turn.', bitten(full, ...answer), { now: eaten(full, answer) })
        } else yield draw([], 'Here that is a good bite already. But say it was not, and the other one had a good answer. That answer takes the corner too, so you could have made it yourself.', nibbled, { now: [corner] })
        yield draw([], 'Every bite takes the corner with it. So either the nibble wins, or the answer to it does if you make it first. A whole bar is always won, and we do not even know how.', full, { good: allOf(full) })
        const outer = bitesOf(full).filter(([r, c]) => !r || !c)
        // With a single row or column the very first bite is good, and the others are never tried
        if (rows > 1 && columns > 1) yield draw('bar', 'That helps: a bite in the top row or in the left column leaves a smaller whole bar. There the other one bites first and wins. So these bites are out.', full, { bad: outer })
        const isBar = (shape) => shape[0] === shape.at(-1)
        for (const bite of bitesOf(full)) {
          const rest = bitten(full, ...bite)
          if (isBar(rest)) {
            if (rest.length * rest[0] > 1) continue
            yield draw(['bar', 'end'], `A bite at ${at(bite)} leaves only the mustard, the one bar that is not won. So return ${pair(bite)}.`, rest, { good: eaten(full, bite) })
            return bite
          }
          if (winsFrom(rest)) {
            const answer = goodBite(rest)
            yield draw('try', `A bite at ${at(bite)} leaves ${inRows(rest)}. The other one answers at ${at(answer)}, and you have lost. So this bite is out.`, bitten(rest, ...answer), { now: eaten(full, bite), pair: eaten(rest, answer) })
            continue
          }
          yield draw('try', `Try ${at(bite)}. That leaves ${inRows(rest)}. Does the other one have a good bite there? One that leaves a whole bar is bad for them too.`, rest, { now: eaten(full, bite) })
          let shown = 0, more = 0, told = 0
          for (const second of bitesOf(rest)) {
            const third = bitten(rest, ...second)
            if (isBar(third)) continue
            if (shown++ >= 4) { more++; continue }
            const answer = goodBite(third)
            const then = name(bitten(third, ...answer))
            yield draw('try', `If they bite at ${at(second)}, you bite at ${at(answer)}. ${then !== '2-1' ? `That leaves ${inRows(bitten(third, ...answer))}, and they have lost.` : told++ ? 'Again that leaves rows of 2 and 1, and they have lost.' : 'That leaves rows of 2 and 1: they eat one piece, you the other, and they get the mustard.'}`, bitten(third, ...answer), { gone: eaten(full, bite), pair: eaten(rest, second), now: eaten(third, answer) })
          }
          yield draw(['lost', 'end'], `${more ? 'The other bites have good answers as well. ' : ''}So the other one has lost there, and the bite at ${at(bite)} wins: return ${pair(bite)}.`, rest, { good: eaten(full, bite) })
          return bite
        }
      },
      code: {
        python: `
def first_bite(rows, columns):
    known = {}

    def rest_after(shape, row, column):
        cut = (min(x, column) for x in shape[row:])
        return shape[:row] + tuple(x for x in cut if x > 0)

    def good_bite(shape):
        for row in range(len(shape)):
            for column in range(shape[row]):
                if row == 0 and column == 0:
                    continue                                       # the mustard
                if not wins(rest_after(shape, row, column)):       #@ try
                    return [row, column]                           #@ end
        return None                                                #@ lost

    def wins(shape):
        if shape[0] == shape[-1]:                                  # a whole bar
            return len(shape) * shape[0] > 1                       #@ bar
        if shape not in known:
            known[shape] = good_bite(shape) is not None
        return known[shape]

    return good_bite((columns,) * rows)
`,
        js: `
function firstBite(rows, columns) {
  const known = new Map();

  function restAfter(shape, row, column) {
    const cut = shape.slice(row).map((x) => Math.min(x, column));
    return [...shape.slice(0, row), ...cut.filter((x) => x > 0)];
  }

  function goodBite(shape) {
    for (let row = 0; row < shape.length; row++) {
      for (let column = 0; column < shape[row]; column++) {
        if (row === 0 && column === 0) continue;                   // the mustard
        const rest = restAfter(shape, row, column);                //@ try
        if (!wins(rest)) return [row, column];                     //@ end
      }
    }
    return null;                                                   //@ lost
  }

  function wins(shape) {
    if (shape[0] === shape[shape.length - 1]) {                    // a whole bar
      return shape.length * shape[0] > 1;                          //@ bar
    }
    const key = shape.join("-");
    if (!known.has(key)) known.set(key, goodBite(shape) !== null);
    return known.get(key);
  }

  return goodBite(Array(rows).fill(columns));
}
`,
        java: `
import java.util.*;

class Solution {
  static Map<String, Boolean> known;

  static int[] firstBite(int rows, int columns) {
    known = new HashMap<>();
    int[] bar = new int[rows];
    Arrays.fill(bar, columns);
    return goodBite(bar);
  }

  static int[] restAfter(int[] shape, int row, int column) {
    int[] rest = shape.clone();
    for (int i = row; i < rest.length; i++) rest[i] = Math.min(rest[i], column);
    return Arrays.stream(rest).filter(x -> x > 0).toArray();
  }

  static int[] goodBite(int[] shape) {
    for (int row = 0; row < shape.length; row++) {
      for (int column = 0; column < shape[row]; column++) {
        if (row == 0 && column == 0) continue;                     // the mustard
        int[] rest = restAfter(shape, row, column);                //@ try
        if (!wins(rest)) return new int[] {row, column};           //@ end
      }
    }
    return null;                                                   //@ lost
  }

  static boolean wins(int[] shape) {
    if (shape[0] == shape[shape.length - 1]) {                     // a whole bar
      return shape.length * shape[0] > 1;                          //@ bar
    }
    String key = Arrays.toString(shape);
    if (!known.containsKey(key)) known.put(key, goodBite(shape) != null);
    return known.get(key);
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

map<vector<int>, bool> known;
bool wins(const vector<int>& shape);

vector<int> restAfter(vector<int> shape, int row, int column) {
  for (int i = row; i < (int)shape.size(); i++) shape[i] = min(shape[i], column);
  while (shape.back() == 0) shape.pop_back();
  return shape;
}

// The good bite, or an empty list if there is none
vector<int> goodBite(const vector<int>& shape) {
  for (int row = 0; row < (int)shape.size(); row++) {
    for (int column = 0; column < shape[row]; column++) {
      if (row == 0 && column == 0) continue;                       // the mustard
      vector<int> rest = restAfter(shape, row, column);            //@ try
      if (!wins(rest)) return {row, column};                       //@ end
    }
  }
  return {};                                                       //@ lost
}

bool wins(const vector<int>& shape) {
  if (shape[0] == shape.back()) {                                  // a whole bar
    return shape.size() * shape[0] > 1;                            //@ bar
  }
  if (!known.count(shape)) known[shape] = !goodBite(shape).empty();
  return known[shape];
}

vector<int> firstBite(int rows, int columns) {
  known.clear();
  return goodBite(vector<int>(rows, columns));
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always leaves the top row and the left column',
      js: `
function firstBite(rows, columns) {
  return [rows > 1 ? 1 : 0, columns > 1 ? 1 : 0];
}
`,
    },
    {
      name: 'Takes the first bite after which the other one can win',
      js: `
function firstBite(rows, columns) {
  const known = new Map(), rest = (s, r, c) => s.map((x, i) => (i < r ? x : Math.min(x, c))).filter(Boolean);
  function wins(s) {
    const key = s.join();
    if (!known.has(key)) known.set(key, s.some((x, r) => { for (let c = r ? 0 : 1; c < x; c++) if (!wins(rest(s, r, c))) return true; return false; }));
    return known.get(key);
  }
  const bar = Array(rows).fill(columns);
  for (let r = 0; r < rows; r++) for (let c = r ? 0 : 1; c < columns; c++) if (wins(rest(bar, r, c))) return [r, c];
  return columns > 1 ? [0, 1] : [1, 0];
}
`,
    },
    {
      name: 'Bites off only the rest of one row',
      js: `
function firstBite(rows, columns) {
  // Every row is then a pile of its own, and the top one has a piece less
  let x = columns - 1;
  for (let r = 1; r < rows; r++) x ^= columns;
  if (columns > 1 && ((columns - 1) ^ x) < columns - 1) return [0, ((columns - 1) ^ x) + 1];
  for (let r = 1; r < rows; r++) if ((columns ^ x) < columns) return [r, columns ^ x];
  return [0, 0];
}
`,
    },
    {
      name: 'Returns the column before the row',
      js: `
function firstBite(rows, columns) {
  const known = new Map(), rest = (s, r, c) => s.map((x, i) => (i < r ? x : Math.min(x, c))).filter(Boolean);
  function good(s) {
    const key = s.join();
    if (known.has(key)) return known.get(key);
    let found = null;
    for (let r = 0; r < s.length && !found; r++) for (let c = r ? 0 : 1; c < s[r] && !found; c++) if (!good(rest(s, r, c))) found = [c, r];
    known.set(key, found);
    return found;
  }
  return good(Array(rows).fill(columns));
}
`,
    },
  ],
  mistakes: [
    { title: 'Copying although the arms are not equal', text: 'With 2 rows and 3 columns the bite in the middle leaves arms of 2 pieces and of 1. The other one makes them equal, and from then on copies you. It only works for bars with as many rows as columns.', wrong: 'Always leaves the top row and the left column', shows: { rows: 2, columns: 3 } },
    { title: 'Mixing up whose turn it is', text: 'After your bite the other one has the turn. So you look for a rest that is lost for the one who bites there, not for one that is won.', wrong: 'Takes the first bite after which the other one can win', shows: { rows: 2, columns: 2 } },
    { title: 'Leaving pieces below the bite', text: 'A bite takes away the pieces below as well, in every row further down. If you shorten only one row, you get a rest with holes that can never come up.', wrong: 'Bites off only the rest of one row', shows: { rows: 3, columns: 3 } },
    { title: 'Changing row and column', text: 'The first number says which row, counted from the top, the second which column. For bars like 3 by 3 nobody notices when they are changed over, for 2 by 4 they do.', wrong: 'Returns the column before the row', shows: { rows: 2, columns: 4 } },
    { title: 'Using the thought with the corner for every shape', text: 'It holds for whole bars only. In the shape 2-1 you can eat the right piece or the lower one, and neither bite takes the other piece with it. This shape is lost.' },
  ],
  questions: [
    { q: 'Is there a rule for the first bite?', a: 'For some bars. With as many rows as columns it is always row 1, column 1. With two rows it is the last piece of the lower one, and with a single row everything except the mustard. For larger bars nobody knows a short rule, they have to be searched.' },
    { q: 'Is there always just one good first bite?', a: 'Up to 8 by 8 there is, all of them have been tried. But it is no law: a bar with 8 rows and 10 columns has two of them.' },
    { q: 'How many shapes are there for other sizes?', a: 'As many as there are walks along the edge. For 8 by 8 that is 16 steps, 8 of them up and 8 to the right. You can choose 8 places out of 16 in 12,870 ways, and one of them is the empty bar.' },
    { q: 'How can one be sure to win without knowing how?', a: 'Because there are only two possibilities, and both are good for the one who begins. Either the small nibble wins, or the answer to it does, and that bite was open from the start. This is a proof that something exists, not a way to find it.' },
    { q: 'What if there is no mustard, and the last piece wins?', a: 'Then the game is over before it begins: bite at row 0, column 0 and take the whole bar.' },
  ],
  related: ['which-first-move-wins', 'take-a-square-number', 'two-piles-one-or-both-equally', 'piles-of-stones'],
}
