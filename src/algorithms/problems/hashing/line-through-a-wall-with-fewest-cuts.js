const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const total = (row) => row.reduce((sum, width) => sum + width, 0)

// Every brick with its row, its left end and its right end
const bricksOf = (wall) => wall.flatMap((row, r) => { let x = 0; return row.map((width) => ({ row: r, from: x, to: (x += width), width })) })
const wallOf = (wall, tone = () => '', at) => {
  const bricks = bricksOf(wall), tones = {}
  bricks.forEach((b, i) => { const t = tone(b); if (t) (tones[t] ??= []).push(i) })
  return { bars: bricks.map((b) => [b.from, b.to, String(b.width)]), row: bricks.map((b) => b.row), tone: tones, ...(at === undefined ? {} : { at: { x: at } }) }
}
const cutAt = (x) => (b) => (b.from < x && x < b.to ? 'bad' : b.from === x || b.to === x ? 'good' : '')
const cutsAt = (wall, x) => bricksOf(wall).filter((b) => b.from < x && x < b.to).length

export default {
  rank: 684,
  title: 'Line through a wall with fewest cuts',
  also: ['brick wall', 'least bricks', 'vertical line through a brick wall'],
  level: 'medium',
  tags: ['hash map', 'prefix sums', 'counting'],
  topics: ['hash-tables'],
  about: 'Find the straight line from the ceiling to the floor that cuts through as few bricks of a wall as possible.',

  task: [
    'An electrician wants to lay a cable straight down a brick wall. `wall` lists the rows from top to bottom, and each row lists the widths of its bricks from left to right. All rows are equally wide.',
    'The groove for the cable runs from the ceiling to the floor. Where it meets a joint between two bricks, it goes through the soft mortar. Everywhere else a brick has to be cut. Return the smallest number of bricks to cut. The groove must be inside the wall, not along its left or right edge.',
  ],
  call: {
    name: 'fewestCuts',
    takes: { wall: { type: 'int[][]', label: 'Rows of brick widths', min: 1, max: 1000000000, least: 1, upTo: 10000, most: 6 } },
    gives: 'int',
    valid({ wall }) {
      if (wall.some((row) => !row.length)) return 'Each row needs at least one brick.'
      if (wall.some((row) => total(row) !== total(wall[0]))) return 'All rows have to be equally wide.'
      if (total(wall[0]) > 1000000000) return 'The wall can be at most 1,000,000,000 wide.'
      if (total(wall[0]) < 2) return 'The wall has to be at least 2 wide, or there is no place inside it.'
      if (wall.flat().length > 20000) return 'At most 20,000 bricks are allowed.'
    },
  },
  examples: [
    { in: { wall: [[2, 3, 2], [4, 3], [1, 1, 5], [2, 2, 3], [5, 2]] }, out: 2, why: 'At distance 2 from the left, three of the five rows have a joint. Only two bricks have to be cut there: the 4 in the second row and the 5 in the last.' },
    { in: { wall: [[3, 1], [1, 3], [2, 2]] }, out: 2, why: 'No two joints lie below each other. Wherever the groove runs, at most one row lets it through.' },
    { in: { wall: [[4], [4], [4]] }, out: 3, why: 'There is no joint at all, so each row costs one brick.' },
    { in: { wall: [[1, 2, 1], [3, 1], [1, 1, 1, 1]] }, out: 0, why: 'All three rows have a joint at 3. The groove needs no brick at all.' },
  ],
  limits: [
    { is: '1 to 10,000 rows, together at most 20,000 bricks', met: ({ wall }) => wall.length === 10000 && wall.flat().length === 20000, so: 'All bricks can be looked at once, even a few times. But not once for each place where the groove could run.' },
    { is: 'The wall is up to 1,000,000,000 wide', met: ({ wall }) => total(wall[0]) === 1000000000, so: 'Trying every place from left to right is out of the question. Only a few places can be the best.' },
  ],
  hints: [
    'Where could the groove run so that it saves at least one brick? You do not have to try all other places.',
    'A brick is saved where a row has a joint. So count the joints that lie below each other, not the bricks.',
    'How far from the left edge is a joint? Add up the widths of the bricks before it. Joints with the same distance lie below each other.',
  ],
  asks: {
    views: { wall: { type: 'intervals', label: 'wall: each brick with its width' } },
    *steps({ wall }) {
      yield { say: 'Five rows of bricks. The number on a brick is its width, and all rows are 7 wide.', wall: wallOf(wall) }
      yield { say: 'Here the groove is 3 away from the left edge. It meets no joint, so five bricks have to be cut.', vars: { x: 3, cuts: 5 }, wall: wallOf(wall, cutAt(3), 3) }
      yield { say: 'At 4 two rows have a joint, and the groove runs through the mortar there. Three bricks have to be cut.', vars: { x: 4, cuts: 3 }, wall: wallOf(wall, cutAt(4), 4) }
      yield { say: 'At 2 three rows have a joint. Only two bricks have to be cut.', vars: { x: 2, cuts: 2 }, wall: wallOf(wall, cutAt(2), 2) }
      yield { say: 'At the edge no brick would be cut. But a cable there is not inside the wall, so this does not count.', vars: { x: 0 }, wall: wallOf(wall, () => 'gone', 0) }
      yield { say: 'No other place needs fewer than two bricks. The answer is 2.', vars: { answer: 2 }, wall: wallOf(wall, cutAt(2), 2) }
    },
  },
  cases: [
    { name: 'One brick', in: { wall: [[2]] } },
    { name: 'One row with a joint', in: { wall: [[2, 3]] } },
    { name: 'As many bricks before, but another place', in: { wall: [[1, 2, 3], [3, 2, 1], [2, 2, 2]] } },
    { name: 'The first row has no joint', in: { wall: [[6], [2, 4], [2, 3, 1], [5, 1]] } },
    { name: 'Joints with a gap between them', in: { wall: [[1, 4], [1, 4], [3, 2], [2, 3], [3, 2], [3, 2]] } },
    { name: 'A narrow wall', in: { wall: [[1, 1], [2], [2], [1, 1]] } },
    { name: 'Joints in a stair', in: { wall: [[1, 4], [2, 3], [3, 2], [4, 1]] } },
    { name: 'The widest wall', in: { wall: [[1000000000], [500000000, 500000000], [499999999, 500000001]] } },
  ],
  large: [1000, 20000],
  random(r, n) {
    if (!n) {
      const wide = r.int(3, 8)
      return { wall: r.list(r.int(2, 5), () => { const row = []; for (let left = wide; left > 0;) { const width = Math.min(left, r.int(1, 4)); row.push(width); left -= width } return row }) }
    }
    // Two bricks to a row on average: single bricks and rows of three, with joints that repeat
    const wide = 1000000000, places = [...new Set(r.list(30, () => r.int(1, wide - 1)))].sort((a, b) => a - b)
    return { wall: Array.from({ length: n >> 1 }, (_, i) => {
      if (i % 2) return [wide]
      const a = r.int(0, places.length - 2), b = r.int(a + 1, places.length - 1)
      return [places[a], places[b] - places[a], wide - places[b]]
    }) }
  },
  worst: (n) => ({ wall: Array.from({ length: 4 }, () => Array(n >> 2).fill(2)) }),

  approaches: [
    {
      id: 'try-every-joint',
      name: 'Try the groove at every joint',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n is the number of bricks. There are fewer than n joints, and for each of them the rows are walked through again to see what is cut.',
      idea: [
        'A groove that meets no joint cuts a brick in every row. Nothing is worse than that. So only places with a joint are worth trying, or none if there is no joint at all.',
        'Take each joint of each row. Run the groove down there and look at all rows: add up the widths from the left. If the sum hits the place exactly, the row has a joint. If it jumps over it, a brick is cut.',
      ],
      right: 'Whatever the best place is, either it cuts a brick in each row, and then `best` has this value from the start. Or at least one row has a joint there, and then the place is tried. So the best place cannot be missed.',
      use: 'For a small wall. It also shows which bricks are cut.',
      views: { wall: { type: 'intervals', label: 'wall: each brick with its width' } },
      *steps({ wall }) {
        let best = wall.length
        const tried = new Set()
        yield { at: 'begin', say: `Without any joint each of the ${wall.length} rows costs one brick. That is the worst there can be.`, vars: { best }, wall: wallOf(wall) }
        for (const [r, row] of wall.entries()) {
          let x = 0
          for (const width of row.slice(0, -1)) {
            x += width
            const cuts = cutsAt(wall, x), better = cuts < best, again = tried.has(x)
            tried.add(x)
            if (better) best = cuts
            yield { at: ['place', 'cut', 'best'], say: `Row ${r} has a joint at ${x}.${again ? ' This place was tried before.' : ''} A groove there cuts ${count(cuts, 'brick')}. ${better ? 'That is the best so far.' : `The best stays ${best}.`}`, vars: { best, x, cuts }, wall: wallOf(wall, cutAt(x), x) }
          }
        }
        yield { at: 'end', say: `All joints are tried. At least ${count(best, 'brick has', 'bricks have')} to be cut.`, vars: { best }, wall: wallOf(wall) }
        return best
      },
      code: {
        python: `
def fewest_cuts(wall):
    best = len(wall)                 #@ begin
    for row in wall:
        x = 0
        for i in range(len(row) - 1):
            x += row[i]              #@ place
            best = min(best, cuts_at(wall, x))   #@ best
    return best                      #@ end

def cuts_at(wall, x):
    cuts = 0
    for row in wall:
        at = 0
        for width in row:
            at += width
            if at >= x:
                break
        cuts += at > x               #@ cut
    return cuts
`,
        js: `
function fewestCuts(wall) {
  let best = wall.length;            //@ begin
  for (const row of wall) {
    let x = 0;
    for (let i = 0; i < row.length - 1; i++) {
      x += row[i];                   //@ place
      best = Math.min(best, cutsAt(wall, x));   //@ best
    }
  }
  return best;                       //@ end
}

function cutsAt(wall, x) {
  let cuts = 0;
  for (const row of wall) {
    let at = 0;
    for (let i = 0; at < x; i++) {
      at += row[i];
    }
    if (at > x) cuts++;              //@ cut
  }
  return cuts;
}
`,
        java: `
class Solution {
  static int fewestCuts(int[][] wall) {
    int best = wall.length;          //@ begin
    for (int[] row : wall) {
      int x = 0;
      for (int i = 0; i < row.length - 1; i++) {
        x += row[i];                 //@ place
        best = Math.min(best, cutsAt(wall, x));   //@ best
      }
    }
    return best;                     //@ end
  }

  static int cutsAt(int[][] wall, int x) {
    int cuts = 0;
    for (int[] row : wall) {
      int at = 0;
      for (int i = 0; at < x; i++) {
        at += row[i];
      }
      if (at > x) cuts++;            //@ cut
    }
    return cuts;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cutsAt(const vector<vector<int>>& wall, int x) {
  int cuts = 0;
  for (const auto& row : wall) {
    int at = 0;
    for (int i = 0; at < x; i++) {
      at += row[i];
    }
    if (at > x) cuts++;              //@ cut
  }
  return cuts;
}

int fewestCuts(const vector<vector<int>>& wall) {
  int best = wall.size();            //@ begin
  for (const auto& row : wall) {
    int x = 0;
    for (size_t i = 0; i + 1 < row.size(); i++) {
      x += row[i];                   //@ place
      best = min(best, cutsAt(wall, x));   //@ best
    }
  }
  return best;                       //@ end
}
`,
      },
    },
    {
      id: 'count-the-joints',
      name: 'Count the joints at each place',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of bricks. Each brick is added up once, and each joint raises one count in the map.',
      idea: [
        'Turn the question round. A groove cuts one brick in each row, except in the rows with a joint at this place. So fewest cuts means most joints below each other.',
        'The bricks are not needed for that at all. Go through each row and add up the widths. After each brick but the last the sum is the place of a joint. Count in a map how many rows have a joint at each place.',
        'The answer is the number of rows minus the largest count.',
      ],
      right: 'Two joints of one row never lie at the same place, because every brick is at least 1 wide. So the count of a place is the number of rows that let the groove through, and in all other rows exactly one brick is cut. The more rows let it through, the fewer are left. The right edge is left out, or it would win every time with a count for each row.',
      use: 'Always. The answer comes from places that occur, so a wall that is a billion wide is no harder than a narrow one.',
      views: { wall: { type: 'intervals', label: 'wall: each brick with its width' }, joints: { type: 'map', label: 'joints: place → rows with a joint there' } },
      *steps({ wall }) {
        const joints = new Map()
        let most = 0
        yield { at: 'begin', say: 'No joint is counted yet. Add up the widths in each row, from the left.', vars: { most }, wall: wallOf(wall), joints: { pairs: joints } }
        for (const [r, row] of wall.entries()) {
          let x = 0
          for (const [i, width] of row.entries()) {
            if (i === row.length - 1) break
            x += width
            joints.set(x, (joints.get(x) ?? 0) + 1)
            const here = joints.get(x), better = here > most
            if (better) most = here
            const tone = (b) => (b.row === r && b.to <= x ? 'now' : b.row < r && b.to === x ? 'good' : b.row > r ? 'gone' : '')
            yield { at: ['joint', 'note', 'most'], say: `Row ${r}: ${i ? `${x - width} + ${width} = ${x}, so there is a joint at ${x}.` : `the first brick is ${width} wide, so there is a joint at ${x}.`} ${here === 1 ? 'It is the first one at this place.' : `That makes ${here} at this place${better ? ', more than anywhere else' : ''}.`}`, vars: { most, x }, wall: wallOf(wall, tone, x), joints: { pairs: joints, tone: { now: [x] } } }
          }
        }
        const best = [...joints].find(([, c]) => c === most)?.[0]
        yield { at: 'end', say: most ? `The most joints below each other are ${most}, at ${best}. Of ${count(wall.length, 'row')} that leaves ${wall.length} − ${most} = ${count(wall.length - most, 'brick')} to cut.` : `There is no joint at all, so all ${wall.length} rows cost a brick.`, vars: { most }, wall: best === undefined ? wallOf(wall) : wallOf(wall, cutAt(best), best), joints: { pairs: joints, tone: most ? { good: [best] } : {} } }
        return wall.length - most
      },
      code: {
        python: `
def fewest_cuts(wall):
    joints = {}                                  #@ begin
    most = 0                                     #@ begin
    for row in wall:
        x = 0
        for width in row[:-1]:
            x += width                           #@ joint
            joints[x] = joints.get(x, 0) + 1     #@ note
            most = max(most, joints[x])          #@ most
    return len(wall) - most                      #@ end
`,
        js: `
function fewestCuts(wall) {
  const joints = new Map();                      //@ begin
  let most = 0;                                  //@ begin
  for (const row of wall) {
    let x = 0;
    for (let i = 0; i < row.length - 1; i++) {
      x += row[i];                               //@ joint
      const here = (joints.get(x) ?? 0) + 1;
      joints.set(x, here);                       //@ note
      most = Math.max(most, here);               //@ most
    }
  }
  return wall.length - most;                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestCuts(int[][] wall) {
    Map<Integer, Integer> joints = new HashMap<>();   //@ begin
    int most = 0;                                //@ begin
    for (int[] row : wall) {
      int x = 0;
      for (int i = 0; i < row.length - 1; i++) {
        x += row[i];                             //@ joint
        int here = joints.merge(x, 1, Integer::sum);   //@ note
        most = Math.max(most, here);             //@ most
      }
    }
    return wall.length - most;                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int fewestCuts(const vector<vector<int>>& wall) {
  unordered_map<int, int> joints;                //@ begin
  int most = 0;                                  //@ begin
  for (const auto& row : wall) {
    int x = 0;
    for (size_t i = 0; i + 1 < row.size(); i++) {
      x += row[i];                               //@ joint
      joints[x]++;                               //@ note
      most = max(most, joints[x]);               //@ most
    }
  }
  return (int)wall.size() - most;                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the right edge as a joint',
      js: `
function fewestCuts(wall) {
  const joints = new Map();
  let most = 0;
  for (const row of wall) {
    let x = 0;
    for (const width of row) {
      x += width;
      joints.set(x, (joints.get(x) ?? 0) + 1);
      most = Math.max(most, joints.get(x));
    }
  }
  return wall.length - most;
}
`,
    },
    {
      name: 'Compares the numbers of the bricks instead of their places',
      js: `
function fewestCuts(wall) {
  const joints = new Map();
  let most = 0;
  for (const row of wall) for (let i = 0; i < row.length - 1; i++) {
    joints.set(i, (joints.get(i) ?? 0) + 1);
    most = Math.max(most, joints.get(i));
  }
  return wall.length - most;
}
`,
    },
    {
      name: 'Tries only the joints of the first row',
      js: `
function fewestCuts(wall) {
  const placesOf = (row) => { let x = 0; return row.slice(0, -1).map((width) => (x += width)); };
  const rows = wall.map((row) => new Set(placesOf(row)));
  let best = wall.length;
  for (const x of rows[0]) best = Math.min(best, rows.filter((row) => !row.has(x)).length);
  return best;
}
`,
    },
    {
      name: 'Counts only joints in rows that follow each other',
      js: `
function fewestCuts(wall) {
  let most = 0, above = new Map();
  for (const row of wall) {
    const here = new Map();
    let x = 0;
    for (let i = 0; i < row.length - 1; i++) {
      x += row[i];
      here.set(x, (above.get(x) ?? 0) + 1);
      most = Math.max(most, here.get(x));
    }
    above = here;
  }
  return wall.length - most;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the edge for a joint', text: 'If you add up all widths of a row, the last sum is the right edge of the wall. It is the same in every row, so it always wins, and the answer is always 0. Leave out the last brick of each row.', wrong: 'Counts the right edge as a joint', shows: { wall: [[1, 2], [2, 1]] } },
    { title: 'Counting bricks instead of adding widths', text: 'The second joint of one row need not lie below the second joint of another. What counts is the distance from the left edge, so the sum of the widths.', wrong: 'Compares the numbers of the bricks instead of their places', shows: { wall: [[1, 3], [3, 1]] } },
    { title: 'Looking only at the top row', text: 'The best place may have no joint in the first row. Every row can be the one where a good place shows up first.', wrong: 'Tries only the joints of the first row', shows: { wall: [[4], [1, 3], [1, 3]] } },
    { title: 'Wanting the joints without a gap', text: 'The groove goes on below a brick that was cut. Joints far apart from each other save as much as joints in rows that follow each other.', wrong: 'Counts only joints in rows that follow each other', shows: { wall: [[1, 2], [3], [1, 2]] } },
    { title: 'No joint at all', text: 'If each row is one brick, the map stays empty. Begin `most` with 0, or the largest value of an empty map is asked for, and that is an error in many languages.' },
  ],
  questions: [
    { q: 'Why is it enough to look at joints?', a: 'Between two joints nothing changes: the groove cuts the same bricks if it moves a little to the left or right. Only at a joint can the number drop. And if there is no joint, all places are equally bad.' },
    { q: 'How do I find the place, not only the number?', a: 'Remember the place `x` together with `most` whenever a count beats the best one so far. At the end you have the place where the groove should run. If there is no joint at all, no count beats 0, and every place inside the wall is equally good.' },
    { q: 'What if the rows were not equally wide?', a: 'Then a row that ends at a place or before it costs no brick there. So try the places of all joints and also the ends of the shorter rows. For each one count the rows with a joint there and the rows that end there or before it.' },
    { q: 'Could I sort the places instead?', a: 'Yes. Put the places of all joints into one list and sort it. Equal places then stand together, and the longest group gives the answer. That takes O(n log n) instead of O(n).' },
  ],
  related: ['longest-stretch-with-as-many-zeros-as-ones', 'sum-of-a-range-many-questions', 'count-equal-pairs', 'pairs-that-keep-their-distance'],
}
