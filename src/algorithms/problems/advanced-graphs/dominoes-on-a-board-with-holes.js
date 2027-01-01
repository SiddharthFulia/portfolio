const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const loungers = (k) => (k === 1 ? '1 lounger' : `${k} loungers`)
const letter = (k) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[k] ?? `${k + 1}`
// Everything a drawing needs. The squares are numbered in reading order
function plan(roof) {
  const high = roof.length, wide = roof[0].length, free = [...roof.join('')].map((c) => c === '.')
  const spot = (i) => [Math.floor(i / wide), i % wide], at = (i) => `(${spot(i).join(', ')})`
  const near = upTo(high * wide).map((i) => { const [r, c] = spot(i); return [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]].filter(([x, y]) => x >= 0 && y >= 0 && x < high && y < wide && free[x * wide + y]).map(([x, y]) => x * wide + y) })
  const plain = (i) => spot(i)[0] % 2 === spot(i)[1] % 2
  // pairs: [first square, second square], the letter comes from the place in the list
  const draw = (pairs, tone = {}, arrows = []) => {
    const cells = free.map((is) => (is ? '.' : '#'))
    pairs.forEach(([a, b], k) => { cells[a] = cells[b] = letter(k) })
    return { rows: upTo(high).map((r) => cells.slice(r * wide, r * wide + wide)), top: upTo(wide).map(String), left: upTo(high).map(String), tone: Object.fromEntries(Object.entries(tone).map(([k, some]) => [k, some.map(spot)])), arrows: arrows.map(([a, b]) => [spot(a), spot(b)]) }
  }
  return { high, wide, free, all: high * wide, at, near, plain, draw }
}

export default {
  rank: 465,
  title: 'Dominoes on a board with holes',
  known: ['maximum domino placement'],
  also: ['domino tiling with blocked cells', 'broken profile dynamic programming', 'bipartite matching on a grid'],
  level: 'hard',
  sections: ['dp-grids', 'dp-advanced'],
  tags: ['matching', 'dynamic programming', 'bitmask', 'backtracking', 'matrix'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Sun loungers two squares long shall stand on a flat roof between the chimneys. How many of them find room at most?',

  task: [
    'A hotel wants to put sun loungers on its flat roof. The roof is given as rows of squares: `.` is a free square, `#` is a chimney.',
    'A lounger is two squares long and one square wide. It can stand along a row or along a column, but not across the corner. No lounger may stand on a chimney or beyond the edge, and no two may share a square.',
    'Return the largest number of loungers that find room at the same time.',
  ],
  call: {
    name: 'mostLoungers',
    takes: { roof: { type: 'string[]', label: 'Rows of the roof', least: 1, upTo: 300, most: 5 } },
    gives: 'int',
    valid({ roof }) {
      if (!roof[0].length || roof.some((row) => row.length !== roof[0].length)) return 'Roof: all rows need the same number of squares, at least one.'
      if (roof[0].length > 8) return 'Roof: at most 8 squares in a row.'
      if (roof.some((row) => /[^#.]/.test(row))) return 'Roof: use . for a free square and # for a chimney.'
    },
  },
  examples: [
    { in: { roof: ['.....', '.##.#', '#....', '##.##'] }, out: 5, why: 'There are 12 free squares, but no six loungers. The three squares (0, 4), (1, 3) and (2, 4) have only two free neighbours in all, so one of the three stays empty.' },
    { in: { roof: ['..#.', '.#..'] }, out: 2, why: 'Three squares on the left and three on the right: one lounger each. The two that are left over only touch at a corner or not at all.' },
    { in: { roof: ['....', '.##.', '....'] }, out: 5, why: 'One after the other all the way round the chimneys. Every square is used.' },
  ],
  limits: [
    { is: '1 to 300 rows', so: 'A roof can have 2,400 squares. With two or three possibilities for each, trying them all is out of the question.' },
    { is: '1 to 8 squares in a row', so: 'The roof is narrow. A row of 8 squares can be covered in only 2⁸ = 256 different ways.', met: ({ roof }) => roof[0].length === 8 },
  ],
  hints: [
    'Going from square to square and putting a lounger wherever one fits sounds good. Look at the first example: where does this waste a square?',
    'Think of the roof as a chessboard. What do the two squares under a lounger always have in common?',
    'So a light square looks for a dark neighbour that is still free. If all of them are covered: could one of those loungers move by one square?',
  ],
  asks: {
    views: { roof: { type: 'grid', label: 'the roof with its chimneys', look: 'map' } },
    *steps({ roof }) {
      const { draw } = plan(roof)
      yield { say: 'A flat roof from above, 4 rows with 5 squares each. Eight squares are taken by chimneys, the other 12 are free.', roof: draw([]) }
      yield { say: 'A lounger is two squares long. It can stand along a row, like A, or along a column, like B.', roof: draw([[0, 1], [8, 13]], { now: [0, 1, 8, 13] }) }
      yield { say: 'Two loungers cannot share a square. B covers (2, 3) already, so no other one can stand on (2, 3) and (2, 4).', roof: draw([[0, 1], [8, 13]], { bad: [13, 14] }) }
      yield { say: 'Four loungers stand here, and four squares are left. But no two of them are side by side, so nothing more fits.', roof: draw([[0, 1], [2, 3], [8, 13], [11, 12]], { bad: [4, 5, 14, 17] }) }
      yield { say: 'Arranged like this there are five. More than that is not possible, so the answer is 5.', roof: draw([[0, 5], [1, 2], [3, 4], [8, 13], [12, 17]], { good: [0, 5, 1, 2, 3, 4, 8, 13, 12, 17] }) }
    },
  },
  hidden: [
    { name: 'A single square', in: { roof: ['.'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Nothing but chimneys', in: { roof: ['##', '##'] }, breaks: 'Code that fails when there is not a single free square to begin with.' },
    { name: 'One row', in: { roof: ['.....'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One square wide', in: { roof: ['.', '.', '#', '.', '.', '.'] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'No chimney at all', in: { roof: ['.....', '.....', '.....', '.....'] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Two opposite corners are missing', in: { roof: ['#...', '....', '....', '...#'] }, breaks: 'Code that divides the number of free squares by two.', catches: ['Divides the number of free squares by two'] },
    { name: 'A comb', in: { roof: ['.....', '.#.#.', '.#.#.'] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Everybody has to move', in: { roof: ['......', '.####.', '.#....', '.#.###'] }, breaks: 'Code that puts a lounger wherever one fits, to the right first.', catches: ['Puts a lounger wherever one fits, to the right first', 'Fills all rows first and then the columns'] },
    { name: 'Down first is not better', in: { roof: ['.#..', '....', '.#.#'] }, breaks: 'Code that divides the number of free squares by two.', catches: ['Divides the number of free squares by two'] },
    { name: 'Two moves, one after the other', in: { roof: ['#..', '##.', '...', '..#'] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'One square cut off at the end', in: { roof: ['...##.'] }, breaks: 'Code that counts both colours and takes the smaller number.', catches: ['Counts both colours and takes the smaller number', 'Divides the number of free squares by two'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Ways that are right but too slow. “Try all three possibilities for each square” runs out of time here.', catches: ['try-every-place', 'Puts a lounger wherever one fits, to the right first', 'Counts both colours and takes the smaller number', 'Divides the number of free squares by two', 'Fills all rows first and then the columns'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Code that fills all rows first and then the columns.', catches: ['Fills all rows first and then the columns'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ? 8 : r.int(1, 6), room = r.pick([0.6, 0.72, 0.85])
    return { roof: r.list(rows, () => r.list(cols, () => (r.chance(room) ? '.' : '#')).join('')) }
  },
  // One long corridor that winds down over the roof, with niches in which a square is left over
  worst: (n) => ({ roof: upTo(n).map((r) => (r % 4 === 0 ? '........' : r % 4 === 1 ? '.#.##.#.' : r % 4 === 2 ? '...#....' : '#.##.#.#')) }),

  approaches: [
    {
      id: 'try-every-place',
      name: 'Try all three possibilities for each square',
      time: 'O(k · 2ᵏ)', space: 'O(s)',
      growth: false,
      cost: 'k is the number of free squares, s that of all squares. Of the three possibilities at a square, “right” and “down” also settle a second square, so there are at most 2ᵏ arrangements, each k decisions long.',
      idea: [
        'Go through the squares in reading order. If a square is still free, there are three possibilities: a lounger that reaches to the right, one that reaches down, or the square stays empty. Try them one after another, and take each one back before the next.',
        'Even if all the squares that are left could be filled, two of them make one lounger. If that does not beat the best arrangement so far, go back at once.',
      ],
      right: 'Take any arrangement and read it in the same order. At each square it does one of the three things: the square begins a lounger to the right, begins one downwards, or is left empty. So every arrangement comes up, except those that cannot beat the best one.',
      use: 'For small roofs up to about 30 squares. It is also the easiest to extend, for example with loungers of different length.',
      views: { roof: { type: 'grid', label: 'loungers A, B, C …', look: 'map' } },
      *steps({ roof }) {
        const { wide, all, free, at, draw } = plan(roof), open = [...free], put = []
        let best = 0, record = []
        const show = (at, say, tone, now = put) => ({ at, say, vars: { loungers: now.length, best }, roof: draw(now, tone) })
        const left = open.filter(Boolean).length
        yield show('begin', `There ${left === 1 ? 'is 1 free square' : `are ${left} free squares`}. Go through them in reading order and try for each one: a lounger to the right, one downwards, or none.`)
        const choose = function* (i, rest) {
          if (put.length + (rest >> 1) <= best) {
            if (best) yield show('skip', `${loungers(put.length)}, and ${rest === 1 ? 'only 1 square is' : `${rest} squares are`} left. At best that makes ${put.length + (rest >> 1)}, not more than ${best}. So go back.`, { gone: upTo(all).filter((j) => open[j]) })
            return
          }
          if (!open[i]) { yield* choose(i + 1, rest); return }
          open[i] = false
          for (const [j, fits, way] of [[i + 1, (i + 1) % wide > 0, 'to the right'], [i + wide, i + wide < all, 'downwards']]) {
            if (!fits || !open[j]) continue
            open[j] = false
            put.push([i, j])
            const more = put.length > best
            if (more) { best = put.length; record = [...put] }
            yield show(more ? ['take', 'best'] : 'take', `At ${at(i)} put lounger ${letter(put.length - 1)} ${way}.${more ? ` ${loungers(best)}: the most so far.` : ''}`, { now: [i, j] })
            yield* choose(i + 1, rest - 2)
            put.pop()
            open[j] = true
          }
          if (put.length + ((rest - 1) >> 1) > best) yield show('leave', `Now let ${at(i)} stay empty.`, { bad: [i] })
          yield* choose(i + 1, rest - 1)
          open[i] = true
        }
        yield* choose(0, left)
        yield show('end', `Everything has been tried. ${best ? `At most ${loungers(best)} ${best === 1 ? 'finds' : 'find'} room.` : 'No lounger finds room.'}`, { good: record.flat() }, record)
        return best
      },
      code: {
        python: `
import sys
sys.setrecursionlimit(5000)

def most_loungers(roof):
    wide = len(roof[0])
    free = [c == "." for row in roof for c in row]
    best = 0

    def choose(i, left, used):
        nonlocal best
        best = max(best, used)                 #@ best
        if used + left // 2 <= best:           #@ skip
            return                             #@ skip
        if not free[i]:
            choose(i + 1, left, used)
            return
        free[i] = False
        for j, fits in ((i + 1, (i + 1) % wide > 0), (i + wide, i + wide < len(free))):
            if fits and free[j]:
                free[j] = False                #@ take
                choose(i + 1, left - 2, used + 1)   #@ take
                free[j] = True
        choose(i + 1, left - 1, used)          #@ leave
        free[i] = True

    choose(0, sum(free), 0)                    #@ begin
    return best                                #@ end
`,
        js: `
function mostLoungers(roof) {
  const wide = roof[0].length;
  const free = [...roof.join('')].map((c) => c === '.');
  let best = 0;

  function choose(i, left, used) {
    if (used > best) best = used;              //@ best
    if (used + Math.floor(left / 2) <= best) return;   //@ skip
    if (!free[i]) return choose(i + 1, left, used);
    free[i] = false;
    for (const j of [(i + 1) % wide ? i + 1 : -1, i + wide]) {
      if (!free[j]) continue;                  // covered, a chimney or beyond the edge
      free[j] = false;                         //@ take
      choose(i + 1, left - 2, used + 1);       //@ take
      free[j] = true;
    }
    choose(i + 1, left - 1, used);             //@ leave
    free[i] = true;
  }

  choose(0, free.filter(Boolean).length, 0);   //@ begin
  return best;                                 //@ end
}
`,
        java: `
class Solution {
  static boolean[] free;
  static int wide, best;

  static void choose(int i, int left, int used) {
    best = Math.max(best, used);               //@ best
    if (used + left / 2 <= best) return;       //@ skip
    if (!free[i]) {
      choose(i + 1, left, used);
      return;
    }
    free[i] = false;
    for (int j : new int[] {(i + 1) % wide > 0 ? i + 1 : free.length, i + wide}) {
      if (j >= free.length || !free[j]) continue;
      free[j] = false;                         //@ take
      choose(i + 1, left - 2, used + 1);       //@ take
      free[j] = true;
    }
    choose(i + 1, left - 1, used);             //@ leave
    free[i] = true;
  }

  static int mostLoungers(String[] roof) {
    String squares = String.join("", roof);
    wide = roof[0].length();
    free = new boolean[squares.length()];
    int count = 0;
    for (int i = 0; i < free.length; i++) {
      free[i] = squares.charAt(i) == '.';
      if (free[i]) count++;
    }
    best = 0;
    choose(0, count, 0);                       //@ begin
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Roof {
  int wide;
  vector<bool> open;
  int best = 0;

  void choose(int i, int left, int used) {
    int all = open.size();
    best = max(best, used);                    //@ best
    if (used + left / 2 <= best) return;       //@ skip
    if (!open[i]) return choose(i + 1, left, used);
    open[i] = false;
    for (int j : {(i + 1) % wide > 0 ? i + 1 : all, i + wide}) {
      if (j >= all || !open[j]) continue;
      open[j] = false;                         //@ take
      choose(i + 1, left - 2, used + 1);       //@ take
      open[j] = true;
    }
    choose(i + 1, left - 1, used);             //@ leave
    open[i] = true;
  }
};

int mostLoungers(const vector<string>& roof) {
  Roof plan;
  plan.wide = roof[0].size();
  for (const string& row : roof) for (char c : row) plan.open.push_back(c == '.');
  int count = std::count(plan.open.begin(), plan.open.end(), true);

  plan.choose(0, count, 0);                    //@ begin
  return plan.best;                            //@ end
}
`,
      },
    },
    {
      id: 'remember-what-sticks-out',
      name: 'Remember only what reaches into the next squares',
      time: 'O(s · 2ʷ)', space: 'O(s + 2ʷ)',
      growth: false,
      cost: 's is the number of squares and w the width of the roof. For each square there are at most 2ʷ patterns, and each one leads to at most three new ones.',
      idea: [
        'Many arrangements of the upper part look different but leave the same squares for the rest. Go through the squares in reading order again. A lounger that begins at a square reaches at most to the square below it, and that one comes `w` squares later.',
        'So for the rest it only matters **which of the next `w` squares are covered already**. Call this a pattern. For each pattern keep just one number: the most loungers with which it can come up.',
        'From square to square each pattern gives up to three new ones: leave the square empty, a lounger to the right, a lounger downwards. If two ways lead to the same pattern, the larger number stays.',
      ],
      right: 'Two arrangements with the same pattern can be continued in exactly the same ways. So the one with fewer loungers can never win any more, and nothing is lost by forgetting it. After the last square nothing reaches out, and the largest number is left.',
      use: 'When the board is narrow, however long it is. With a few changes it also counts in how many ways a board can be covered completely, which the next approach cannot do.',
      views: { roof: { type: 'grid', label: 'violet: the next squares', look: 'map' }, patterns: { type: 'map', label: 'next squares, x is covered → most loungers' } },
      *steps({ roof }) {
        const { wide, all, free, at, draw } = plan(roof)
        let known = new Map([[0, []]]), stones = []
        const text = (mask, i) => upTo(wide).filter((j) => i + j < all).map((j) => (free[i + j] ? ((mask >> j) & 1 ? 'x' : '.') : '#')).join('')
        const top = () => [...known].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])
        const table = (i) => { const rows = top(), shown = rows.slice(0, 8).map(([mask, put]) => [text(mask, i) || 'end', put.length]); return { pairs: rows.length > 8 ? [...shown, [`${rows.length - 8} more`, '…']] : shown, tone: { good: shown.slice(0, 1).map((p) => p[0]) } } }
        const show = (mark, say, i, now = []) => ({ at: mark, say, vars: {}, roof: draw(top()[0][1], { now, kept: upTo(wide).map((j) => i + j).filter((j) => j < all && free[j]) }), patterns: table(i) })
        yield show('begin', `Before the first square nothing is covered: one pattern, 0 loungers. A lounger reaches at most ${wide === 1 ? 'one square' : `${wide} squares`} ahead, so a pattern never needs more.`, 0)
        for (const i of upTo(all)) {
          const next = new Map(), twice = []
          const keep = (mask, put) => { if (next.has(mask)) twice.push([mask, next.get(mask).length, put.length]); if (!next.has(mask) || next.get(mask).length < put.length) next.set(mask, put) }
          for (const [mask, put] of known) {
            const rest = mask >> 1
            keep(rest, put)
            if (mask & 1 || !free[i]) continue
            if ((i + 1) % wide && free[i + 1] && !(mask & 2)) keep(rest | 1, [...put, [i, i + 1]])
            if (free[i + wide]) keep(rest | (1 << (wide - 1)), [...put, [i, i + wide]])
          }
          known = next
          if (!free[i]) {
            stones.push(i)
            if (i + 1 < all && !free[i + 1]) continue
            yield show('leave', `${list(stones.map(at))} ${stones.length > 1 ? 'are chimneys' : 'is a chimney'}. Nothing to decide here, the patterns only move on.`, i + 1)
            stones = []
            continue
          }
          const right = (i + 1) % wide > 0 && free[i + 1], below = free[i + wide], odd = twice.find(([, x, y]) => x !== y) ?? twice[0]
          const ways = [right && 'to the right', below && 'downwards'].filter(Boolean)
          yield show(['leave', ...(right ? ['right'] : []), ...(below ? ['down'] : [])], `${at(i)} ${ways.length ? `can stay empty or begin a lounger ${ways.join(' or ')}, unless one covers it already` : 'has no free square to the right or below, so no lounger begins here'}.${odd ? ` The pattern ${text(odd[0], i + 1) || '“end”'} comes up ${odd[1] === odd[2] ? 'twice, once is enough' : `with ${odd[1]} and with ${odd[2]}, so ${Math.max(odd[1], odd[2])} stays`}.` : ''}`, i + 1, [i])
        }
        const best = top()[0][1]
        yield show('end', `After the last square one pattern is left, and with it the answer: ${best.length}.`, all)
        return best.length
      },
      code: {
        python: `
def most_loungers(roof):
    wide = len(roof[0])
    free = [c == "." for row in roof for c in row] + [False] * wide
    most = {0: 0}                              #@ begin

    for i in range(len(roof) * wide):
        after = {}

        def keep(pattern, count):
            after[pattern] = max(after.get(pattern, 0), count)

        for pattern, count in most.items():    # bit j says: square i + j is covered
            rest = pattern >> 1
            keep(rest, count)                  #@ leave
            if pattern & 1 or not free[i]:
                continue
            if (i + 1) % wide and free[i + 1] and not pattern & 2:
                keep(rest | 1, count + 1)      #@ right
            if free[i + wide]:
                keep(rest | 1 << wide - 1, count + 1)   #@ down
        most = after
    return most[0]                             #@ end
`,
        js: `
function mostLoungers(roof) {
  const wide = roof[0].length;
  const free = [...roof.join('')].map((c) => c === '.');
  let most = new Map([[0, 0]]);                //@ begin

  for (let i = 0; i < free.length; i++) {
    const after = new Map();
    const keep = (pattern, count) => {
      after.set(pattern, Math.max(after.get(pattern) ?? 0, count));
    };
    for (const [pattern, count] of most) {     // bit j says: square i + j is covered
      const rest = pattern >> 1;
      keep(rest, count);                       //@ leave
      if (pattern & 1 || !free[i]) continue;
      if ((i + 1) % wide && free[i + 1] && !(pattern & 2)) {
        keep(rest | 1, count + 1);             //@ right
      }
      if (free[i + wide]) keep(rest | (1 << (wide - 1)), count + 1);   //@ down
    }
    most = after;
  }
  return most.get(0);                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostLoungers(String[] roof) {
    int wide = roof[0].length(), all = roof.length * wide;
    boolean[] free = new boolean[all + wide];
    for (int i = 0; i < all; i++) free[i] = roof[i / wide].charAt(i % wide) == '.';

    int[] most = new int[1 << wide];           // -1: this pattern cannot come up
    Arrays.fill(most, -1);
    most[0] = 0;                               //@ begin
    for (int i = 0; i < all; i++) {
      int[] after = new int[1 << wide];
      Arrays.fill(after, -1);
      for (int pattern = 0; pattern < most.length; pattern++) {
        int count = most[pattern];             // bit j says: square i + j is covered
        if (count < 0) continue;
        int rest = pattern >> 1;
        after[rest] = Math.max(after[rest], count);   //@ leave
        if ((pattern & 1) > 0 || !free[i]) continue;
        if ((i + 1) % wide > 0 && free[i + 1] && (pattern & 2) == 0) {
          after[rest | 1] = Math.max(after[rest | 1], count + 1);   //@ right
        }
        if (free[i + wide]) {
          int below = rest | 1 << (wide - 1);
          after[below] = Math.max(after[below], count + 1);   //@ down
        }
      }
      most = after;
    }
    return most[0];                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int mostLoungers(const vector<string>& roof) {
  int wide = roof[0].size(), all = roof.size() * wide;
  vector<bool> open(all + wide, false);
  for (int i = 0; i < all; i++) open[i] = roof[i / wide][i % wide] == '.';

  vector<int> most(1 << wide, -1);             // -1: this pattern cannot come up
  most[0] = 0;                                 //@ begin
  for (int i = 0; i < all; i++) {
    vector<int> after(1 << wide, -1);
    for (int pattern = 0; pattern < 1 << wide; pattern++) {
      int count = most[pattern];               // bit j says: square i + j is covered
      if (count < 0) continue;
      int rest = pattern >> 1;
      after[rest] = max(after[rest], count);   //@ leave
      if ((pattern & 1) || !open[i]) continue;
      if ((i + 1) % wide > 0 && open[i + 1] && !(pattern & 2)) {
        after[rest | 1] = max(after[rest | 1], count + 1);   //@ right
      }
      if (open[i + wide]) {
        int below = rest | 1 << (wide - 1);
        after[below] = max(after[below], count + 1);   //@ down
      }
    }
    most = after;
  }
  return most[0];                              //@ end
}
`,
      },
    },
    {
      id: 'two-colours-of-squares',
      name: 'Colour the squares and move loungers along',
      time: 'O(k²)', space: 'O(s)',
      growth: false,
      cost: 'k is the number of free squares, s that of all squares. For every second square one search goes over the roof, and each square has at most four neighbours. The width does not matter any more.',
      idea: [
        'Colour every second square violet, as on a chessboard. Two squares side by side always differ, so **every lounger covers one plain and one violet square**. The question becomes: for how many plain squares can you find a violet neighbour of their own?',
        'Go through the plain squares. If a violet neighbour is free, put a lounger there. If all are covered, look further: a lounger that stands in the way may keep its plain square and take another violet one. If that is covered as well, its lounger may move too, and so on.',
        'As soon as a free violet square comes up, all loungers on this way move by one square, and there is room for one more.',
      ],
      right: 'At the end some plain squares are empty. Look at all plain squares that the search reached from them. All their violet neighbours were reached as well, and each of these lies under a lounger whose plain half was reached too. So these plain squares have fewer violet neighbours than they are themselves, and the difference is just the number of empty ones. No arrangement can do better.',
      use: 'For boards that are long and wide. The same idea works for any network with two sides, the roof is only one that you can see.',
      views: { roof: { type: 'grid', label: 'every second free square is violet', look: 'map' } },
      *steps({ roof }) {
        const { all, free, at, near, plain, draw } = plan(roof), other = Array(all).fill(-1), violet = upTo(all).filter((i) => free[i] && !plain(i)), order = []
        const pairs = () => order.filter((a) => other[a] >= 0).map((a) => [a, other[a]]), nameOf = (a) => letter(order.indexOf(a))
        const show = (mark, say, tone = {}, arrows = []) => ({ at: mark, say, vars: { loungers: pairs().length }, roof: draw(pairs(), { kept: violet, ...tone }, arrows) })
        yield show('begin', 'Colour every second square violet, as on a chessboard. A lounger always covers a plain and a violet one. So find a violet neighbour for as many plain squares as possible.')
        for (const start of upTo(all).filter((i) => free[i] && plain(i))) {
          const came = new Map(), line = [start]
          let end = -1
          for (const a of line) { for (const b of near[a]) { if (came.has(b)) continue; came.set(b, a); if (other[b] < 0) { end = b; break } line.push(other[b]) } if (end >= 0) break }
          if (end < 0) {
            const seen = [...came.keys()]
            yield show('ask', !seen.length ? `${at(start)} has no free neighbour at all. It stays empty.` : line.length <= 4 ? `${list(line.map(at))} have only ${seen.length === 1 ? 'one violet neighbour' : `${seen.length} violet neighbours`} in all: ${list(seen.map(at))}. So one of the ${line.length} stays empty, whatever you do.` : `From ${at(start)} no free violet square can be reached. The ${line.length} plain squares on the way have only ${seen.length} violet neighbours, so one stays empty.`, { bad: line, pair: seen })
            continue
          }
          // The way back from the free square: plain, violet, plain, violet …
          const way = []
          for (let b = end; ;) { const a = came.get(b); way.unshift([a, b]); if (a === start) break; b = other[a] }
          order.push(start)
          if (way.length > 1) {
            const moves = way.slice(1), arrows = way.flatMap(([a, b], k) => (k ? [[way[k - 1][1], a], [a, b]] : [[a, b]]))
            order.pop()
            yield show('ask', `${at(start)} has no free violet neighbour. But ${moves.length > 2 ? `if ${loungers(moves.length)} move one after the other, the way ends at ${at(end)}` : moves.length > 1 ? `${nameOf(moves[0][0])} could move to ${at(moves[0][1])} if ${nameOf(moves[1][0])} moves to ${at(end)}` : `${nameOf(moves[0][0])} could move to ${at(end)}`}, which is free.`, { now: [start, end] }, arrows)
            order.push(start)
            for (const [a, b] of way) { other[a] = b; other[b] = a }
            yield show('shift', `${moves.length > 1 ? 'They move' : `${nameOf(moves[0][0])} moves`} by one square each. Now ${at(way[0][1])} is free, and lounger ${nameOf(start)} finds room.`.replace('moves by one square each', 'moves by one square'), { now: way.flat() })
          } else {
            other[start] = end
            other[end] = start
            yield show(['look', 'shift'], `The plain square ${at(start)} finds the violet one at ${at(end)}, which is free. Lounger ${nameOf(start)} stands there.`, { now: [start, end] })
          }
        }
        const put = pairs()
        yield show('end', `Every plain square has had its turn. ${put.length ? `${loungers(put.length)} ${put.length === 1 ? 'stands' : 'stand'} on the roof, and no more are possible.` : 'No lounger finds room.'}`, { good: put.flat() })
        return put.length
      },
      code: {
        python: `
def most_loungers(roof):
    high, wide = len(roof), len(roof[0])

    def beside(r, c):
        for x, y in ((r, c + 1), (r + 1, c), (r, c - 1), (r - 1, c)):
            if 0 <= x < high and 0 <= y < wide and roof[x][y] == ".":
                yield x, y

    plain = [(r, c) for r in range(high) for c in range(wide)
             if roof[r][c] == "." and (r + c) % 2 == 0]
    near = {a: list(beside(*a)) for a in plain}
    other = {}                                 #@ begin

    def place(start):
        came = {}
        line = [start]
        for a in line:
            for b in near[a]:
                if b in came:
                    continue
                came[b] = a                    #@ ask look
                if b in other:
                    line.append(other[b])      #@ ask
                    continue
                while b:                       # b is free: all on this way move by one
                    a = came[b]
                    before = other.get(a)
                    other[a], other[b] = b, a  #@ shift
                    b = before
                return True
        return False

    return sum(place(a) for a in plain)        #@ end
`,
        js: `
function mostLoungers(roof) {
  const wide = roof[0].length;
  const free = [...roof.join('')].map((c) => c === '.');
  const beside = (i) => {
    const right = (i + 1) % wide ? i + 1 : -1, left = i % wide ? i - 1 : -1;
    return [right, i + wide, left, i - wide].filter((j) => free[j]);
  };
  const other = Array(free.length).fill(-1);   //@ begin

  function place(start) {
    const came = new Map(), line = [start];
    for (const a of line) {
      for (let b of beside(a)) {
        if (came.has(b)) continue;
        came.set(b, a);                        //@ ask look
        if (other[b] >= 0) {
          line.push(other[b]);                 //@ ask
          continue;
        }
        while (b >= 0) {                       // b is free: all on this way move by one
          const mine = came.get(b), before = other[mine];
          other[mine] = b;                     //@ shift
          other[b] = mine;                     //@ shift
          b = before;
        }
        return true;
      }
    }
    return false;
  }

  let count = 0;
  for (let i = 0; i < free.length; i++) {
    const plain = (Math.floor(i / wide) + (i % wide)) % 2 === 0;
    if (free[i] && plain && place(i)) count++;
  }
  return count;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static int[] other;                          // the other square of the lounger, or -1

  static boolean place(int start) {
    int[] came = new int[other.length];
    Arrays.fill(came, -1);
    List<Integer> line = new ArrayList<>(List.of(start));
    for (int k = 0; k < line.size(); k++) {
      for (int b : near.get(line.get(k))) {
        if (came[b] >= 0) continue;
        came[b] = line.get(k);                 //@ ask look
        if (other[b] >= 0) {
          line.add(other[b]);                  //@ ask
          continue;
        }
        while (b >= 0) {                       // b is free: all on this way move by one
          int a = came[b], before = other[a];
          other[a] = b;                        //@ shift
          other[b] = a;                        //@ shift
          b = before;
        }
        return true;
      }
    }
    return false;
  }

  static int mostLoungers(String[] roof) {
    int wide = roof[0].length(), all = roof.length * wide;
    String free = String.join("", roof);
    near = new ArrayList<>();
    for (int i = 0; i < all; i++) {
      near.add(new ArrayList<>());
      if (i % wide + 1 < wide && free.charAt(i + 1) == '.') near.get(i).add(i + 1);
      if (i + wide < all && free.charAt(i + wide) == '.') near.get(i).add(i + wide);
      if (i % wide > 0 && free.charAt(i - 1) == '.') near.get(i).add(i - 1);
      if (i >= wide && free.charAt(i - wide) == '.') near.get(i).add(i - wide);
    }
    other = new int[all];
    Arrays.fill(other, -1);                    //@ begin

    int count = 0;
    for (int i = 0; i < all; i++) {
      boolean plain = (i / wide + i % wide) % 2 == 0;
      if (free.charAt(i) == '.' && plain && place(i)) count++;
    }
    return count;                              //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Roof {
  vector<vector<int>> near;
  vector<int> other;                           // the other square of the lounger, or -1

  bool place(int start) {
    vector<int> came(other.size(), -1), line = {start};
    for (size_t k = 0; k < line.size(); k++) {
      for (int b : near[line[k]]) {
        if (came[b] >= 0) continue;
        came[b] = line[k];                     //@ ask look
        if (other[b] >= 0) {
          line.push_back(other[b]);            //@ ask
          continue;
        }
        while (b >= 0) {                       // b is free: all on this way move by one
          int a = came[b], before = other[a];
          other[a] = b;                        //@ shift
          other[b] = a;                        //@ shift
          b = before;
        }
        return true;
      }
    }
    return false;
  }
};

int mostLoungers(const vector<string>& roof) {
  int high = roof.size(), wide = roof[0].size();
  Roof plan{vector<vector<int>>(high * wide), vector<int>(high * wide, -1)};   //@ begin
  for (int r = 0; r < high; r++) for (int c = 0; c < wide; c++) {
    int steps[4][2] = {{r, c + 1}, {r + 1, c}, {r, c - 1}, {r - 1, c}};
    for (auto& [x, y] : steps) {
      if (x < 0 || y < 0 || x == high || y == wide || roof[x][y] != '.') continue;
      plan.near[r * wide + c].push_back(x * wide + y);
    }
  }

  int count = 0;
  for (int r = 0; r < high; r++) for (int c = 0; c < wide; c++) {
    if (roof[r][c] == '.' && (r + c) % 2 == 0 && plan.place(r * wide + c)) count++;
  }
  return count;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts a lounger wherever one fits, to the right first',
      js: `
function mostLoungers(roof) {
  const wide = roof[0].length, free = [...roof.join('')].map((c) => c === '.');
  let count = 0;
  free.forEach((_, i) => {
    const j = [(i + 1) % wide ? i + 1 : -1, i + wide].find((x) => free[x]);
    if (!free[i] || j === undefined) return;
    free[i] = free[j] = false;
    count++;
  });
  return count;
}
`,
    },
    {
      name: 'Counts both colours and takes the smaller number',
      js: `
function mostLoungers(roof) {
  const count = [0, 0];
  roof.forEach((row, r) => [...row].forEach((x, c) => { if (x === '.') count[(r + c) % 2]++; }));
  return Math.min(...count);
}
`,
    },
    {
      name: 'Divides the number of free squares by two',
      js: `
function mostLoungers(roof) {
  return Math.floor([...roof.join('')].filter((x) => x === '.').length / 2);
}
`,
    },
    {
      name: 'Fills all rows first and then the columns',
      js: `
function mostLoungers(roof) {
  const wide = roof[0].length, free = [...roof.join('')].map((c) => c === '.');
  let count = 0;
  for (const step of [1, wide]) {
    for (let i = 0; i < free.length; i++) {
      if (!free[i] || !free[i + step] || (step === 1 && wide > 1 && (i + 1) % wide === 0)) continue;
      free[i] = free[i + step] = false;
      count++;
    }
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Never moving a lounger again', text: 'The first lounger in the corner looks harmless, but it can cut off a square that has no other neighbour. Which place was wrong shows only later. So either try all possibilities or allow loungers to move.', wrong: 'Puts a lounger wherever one fits, to the right first', shows: { roof: ['...', '.##'] } },
    { title: 'Counting colours and stopping there', text: 'Coloured like a chessboard, a roof cannot have more loungers than squares of either colour. But that is only an upper limit. Two squares of different colour that are far apart do not help each other.', wrong: 'Counts both colours and takes the smaller number', shows: { roof: ['.##.'] } },
    { title: 'Just dividing by two', text: 'Two squares make one lounger only if they lie side by side. Between chimneys there are often single squares, and even a connected area can have too many squares of one colour.', wrong: 'Divides the number of free squares by two', shows: { roof: ['.#.', '...', '.#.'] } },
    { title: 'Preferring one direction', text: 'A row filled without gaps can still be bad, because it takes away the only neighbour of the squares above and below. Rows and columns have to be decided together.', wrong: 'Fills all rows first and then the columns', shows: { roof: ['.#', '..', '#.'] } },
    { title: 'Reaching round the edge', text: 'With all squares in one long list, the neighbour on the right is `i + 1`. But the last square of a row has none: `i + 1` is already the first one of the next row, on the other side of the roof.' },
  ],
  questions: [
    { q: 'Can a chessboard without two opposite corners be covered completely?', a: 'No. Both corners have the same colour, so 32 squares of one colour are left and only 30 of the other. Every domino needs one of each, so at most 30 dominoes fit. It is the same argument as here, only with the whole board.' },
    { q: 'How do I see where the loungers stand?', a: 'In the last approach `other` holds it for each square already. In the second one, write down for each pattern from which one it came, and walk back from the end.' },
    { q: 'What if a lounger were three squares long?', a: 'Then there are three colours, and the idea with two sides is gone. For pieces of three squares no quick method is known for any board. On a narrow board the patterns still work, with two rows to remember instead of one.' },
    { q: 'How do I count all ways to cover the board completely?', a: 'Keep the patterns, but add the numbers instead of taking the larger one, and only leave a square empty if it is covered already or a chimney.' },
    { q: 'How do I make the last approach faster?', a: 'Begin with a rough arrangement, for example the first fit, and search only for the squares that are still empty. For very large roofs many searches can run side by side, which brings it to about k · √k steps.' },
  ],
  related: ['most-pairs-between-two-sides', 'can-the-points-be-split-into-two-camps'],
}
