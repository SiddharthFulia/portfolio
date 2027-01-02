const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const ROW = { type: 'row', label: 'colour number of each tile' }
const many = (n) => Math.max(1, Math.floor(n * 0.75))
const near = (r, n) => [r.int(0, n >> 4), r.int(n - 1 - (n >> 4), n - 1)]

const each = (look) => `
function findOtherTiles(tiles, checks) {
  return checks.map(([first, last, colour]) => {
    ${look}
  });
}
`
const jump = ({ other = 'tiles[i - 1] === tiles[i] ? other[i - 1] : i - 1', answer = 'other[last] >= first ? other[last] : -1' }) => `
function findOtherTiles(tiles, checks) {
  const other = [-1];
  for (let i = 1; i < tiles.length; i++) other.push(${other});
  return checks.map(([first, last, colour]) => {
    if (tiles[last] !== colour) return last;
    return ${answer};
  });
}
`

export default {
  rank: 28010,
  title: 'A place with another value',
  known: ['nearest different element', 'not equal on a segment'],
  also: ['find an element not equal to x in a range', 'previous different value'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'range-queries': 'basics' },
  tags: ['dynamic programming'],
  topics: ['arrays'],
  about: 'A long row of tiles should have one colour in each of many stretches. Point at one tile that is wrong, or say that there is none.',

  task: [
    'A tiler has laid a long row of tiles. `tiles[i]` is the number of the colour of tile `i`, counted from 0. Now he walks along with the plan.',
    'Each check `[first, last, colour]` says that the tiles from `first` to `last`, both included, should all have this colour. Return for each check the place of a tile in this stretch that has another colour, or -1 if all tiles are right.',
    'If several tiles are wrong, any of their places is a right answer. Checks may overlap and contradict each other. The row stays as it is.',
  ],
  call: {
    name: 'findOtherTiles',
    takes: {
      tiles: { type: 'int[]', label: 'Colour of each tile', min: 1, max: 100000, least: 1, upTo: 200000, most: 10 },
      checks: { type: 'int[][]', label: 'Checks: first, last, colour', min: 0, max: 199999, least: 1, upTo: 150000, most: 5 },
    },
    gives: 'int[]',
    valid({ tiles, checks }) {
      if (checks.some((x) => x.length !== 3)) return 'Each check has three numbers: the first tile, the last one and the colour.'
      if (checks.some(([a, b]) => a > b)) return 'A check ends before it begins.'
      if (checks.some((x) => x[1] >= tiles.length)) return `A check goes beyond the row. The last tile is ${tiles.length - 1}.`
      if (checks.some((x) => x[2] < 1 || x[2] > 100000)) return 'The colour of a check goes from 1 to 100,000.'
      return undefined
    },
  },
  same: (got, want, { tiles, checks }) => Array.isArray(got) && got.length === want.length && checks.every(([first, last, colour], k) => (want[k] === -1 ? got[k] === -1 : Number.isInteger(got[k]) && got[k] >= first && got[k] <= last && tiles[got[k]] !== colour)),
  examples: [
    { in: { tiles: [3, 3, 3, 5, 5, 3, 3, 3], checks: [[0, 7, 3], [0, 2, 3], [5, 7, 3], [3, 5, 5]] }, out: [4, -1, -1, 5], why: 'In the whole row tiles 3 and 4 have colour 5. Here 3 would be as right as 4. The stretches 0 to 2 and 5 to 7 are fine. In 3 to 5 only the last tile is wrong.' },
    { in: { tiles: [6, 2, 2], checks: [[0, 2, 2], [1, 2, 6], [1, 1, 2]] }, out: [0, 2, -1], why: 'In the first check only tile 0 is wrong. In the second both tiles are, so 1 is right as well.' },
  ],
  limits: [
    { is: '1 to 200,000 tiles and 1 to 150,000 checks', so: 'Looking at all tiles for each check takes up to 30 billion steps.' },
    { is: 'Colours from 1 to 100,000' },
  ],
  hints: [
    'You may choose the place. Is there a tile of the stretch that you would look at first, because it is easy to find?',
    'If the last tile already has another colour, you are done. If it has the right one, you need a tile further left with a colour different from this one. Does that depend on the check?',
    'For each tile, the nearest one to the left with another colour can be noted beforehand. How do you get it from the note of the tile just before?',
  ],
  asks: {
    views: { tiles: ROW },
    *steps({ tiles }) {
      const draw = (say, tone = {}, vars = {}, span) => ({ say, vars, tiles: { cells: tiles, tone, span: span ? { check: span } : {} } })
      yield draw('Eight tiles in two colours, 3 and 5.')
      yield draw('Check 0 to 7 for colour 3: tiles 3 and 4 are wrong. Either place is a right answer.', { bad: [3, 4] }, { answer: 4 }, [0, 7])
      yield draw('Check 0 to 2 for colour 3: all three are right, so the answer is -1.', { good: [0, 1, 2] }, { answer: -1 }, [0, 2])
      yield draw('Check 5 to 7 for colour 3: also fine. The tiles with 5 lie outside.', { good: [5, 6, 7], gone: [3, 4] }, { answer: -1 }, [5, 7])
      yield draw('Check 3 to 5 for colour 5: tile 5 has colour 3. Here it is the only wrong one.', { good: [3, 4], bad: [5] }, { answer: 5 }, [3, 5])
    },
  },
  hidden: [
    { name: 'One tile, and it is wrong', in: { tiles: [100000], checks: [[0, 0, 1]] }, breaks: 'A way that needs a neighbour. And the answer is the place 0, not the colour 100,000 that lies there.', catches: ['Gives the colour instead of the place'] },
    { name: 'Only tile 0 is wrong', in: { tiles: [4, 9, 9, 9], checks: [[0, 3, 9], [1, 3, 9]] }, breaks: 'Taking place 0 for “nothing found”. It is a place like any other.', catches: ['Takes place 0 for nothing'] },
    { name: 'The wrong tile lies before the stretch', in: { tiles: [1, 2, 2, 2, 2], checks: [[2, 4, 2], [1, 1, 2], [0, 4, 2]] }, breaks: 'Jumping to the nearest tile with another colour and not looking whether it is still inside.', catches: ['Jumps out of the stretch'] },
    { name: 'All tiles equal, and all wrong', in: { tiles: [7, 7, 7, 7], checks: [[0, 3, 2], [1, 2, 7], [3, 3, 8]] }, breaks: 'Looking for a place where the colour changes. Here it never changes, and still each tile of the first check is wrong.', catches: ['Looks only for a change of colour'] },
    { name: 'Both ends right, the middle wrong', in: { tiles: [5, 5, 1, 5, 5], checks: [[0, 4, 5], [0, 1, 5], [3, 4, 5]] }, breaks: 'Looking at the two ends only. Tile 2 is the wrong one.', catches: ['Looks only at both ends'] },
    { name: 'The wrong one is far from the end', in: { tiles: [8, 3, 8, 8, 8, 8], checks: [[0, 5, 8], [2, 5, 8], [1, 4, 8]] }, breaks: 'Looking at the last tile and its neighbour only. The nearest other colour is four places away.', catches: ['Goes back by one tile only'] },
    { name: 'A stretch that does not begin at 0', in: { tiles: [2, 2, 6, 2, 2, 2], checks: [[1, 5, 2], [2, 3, 2], [2, 2, 2]] }, breaks: 'Counting the place from the start of the stretch. The wrong tile is number 2 of the row.', catches: ['Counts the place from the start of the stretch'] },
    { name: 'Three thousand tiles, by chance', size: 3000, make: 'random', breaks: 'Any slip at the border of a stretch. Long runs of one colour with single other tiles.', catches: ['Jumps out of the stretch', 'Looks only at both ends', 'Goes back by one tile only'] },
    { name: 'Largest size, short checks', size: 200000, make: 'random', breaks: 'Preparing something for each check that is as long as the whole row.' },
    { name: 'Largest size, one colour', size: 200000, make: (r, n) => ({ tiles: Array(n).fill(12), checks: r.list(many(n), () => [...near(r, n), 12]) }), breaks: 'Walking along equal tiles. All of them are right, so each of the 150,000 walks goes to the end.', catches: ['tile-by-tile'] },
    { name: 'Largest size, one wrong tile half way', size: 200000, make: (r, n) => { const tiles = Array(n).fill(40), at = (n >> 1) + r.int(0, n >> 6); tiles[at] = 41; return { tiles, checks: r.list(many(n), () => [...near(r, n), 40]) } }, breaks: 'Going from tile to tile, from either end. The only wrong one is half a row away.', catches: ['tile-by-tile'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 9), tiles = []
    while (tiles.length < size) { const colour = r.int(1, n ? 6 : 3), run = r.int(1, n ? 20 : 4); for (let k = 0; k < run && tiles.length < size; k++) tiles.push(colour) }
    return { tiles, checks: r.list(n ? many(n) : r.int(1, 5), () => { const a = r.int(0, size - 1), b = Math.min(size - 1, a + r.int(0, n ? 30 : 6)); return [a, b, r.int(0, 3) ? tiles[r.int(a, b)] : r.int(1, n ? 6 : 3)] }) }
  },
  worst: (n) => ({ tiles: Array(n).fill(1), checks: range(0, many(n)).map(() => [0, n - 1, 1]) }),

  approaches: [
    {
      id: 'tile-by-tile',
      name: 'Look at one tile after the other',
      time: 'O(n · q)', space: 'O(1)',
      growth: false,
      cost: 'For q checks. If the wrong tile comes late or not at all, a walk passes up to n tiles. Besides the answers nothing is stored.',
      idea: 'Go from `first` to `last` and stop at the first tile that has another colour than the check wants. If the walk comes to the end, the answer is -1.',
      right: 'The walk sees every tile of the stretch until it finds a wrong one. So it misses none, and it answers -1 only after it has seen them all.',
      use: 'When wrong tiles are frequent: then each walk ends after a few steps.',
      views: { tiles: ROW },
      *steps({ tiles, checks }) {
        const out = []
        for (const [first, last, colour] of checks) {
          const found = range(first, last + 1).find((i) => tiles[i] !== colour) ?? -1, draw = (at, say, tone) => ({ at, say, vars: { colour, answer: found }, tiles: { cells: tiles, tone, span: { check: [first, last] } } })
          out.push(found)
          if (found < 0) yield draw(['walk', 'compare', 'none'], `Check ${first} to ${last} for colour ${colour}: ${first === last ? 'the tile has it' : 'every tile has it'}. The answer is -1.`, { good: range(first, last + 1) })
          else yield draw(['walk', 'compare', 'found'], `Check ${first} to ${last} for colour ${colour}: tile ${found} has ${tiles[found]}. ${found < last ? 'The walk ends here.' : 'It is the last one.'}`, { good: range(first, found), bad: [found] })
        }
        yield { at: 'end', say: `All checks are done: ${list(out)}.`, vars: {}, tiles: { cells: tiles } }
        return out
      },
      code: {
        python: `
def find_other_tiles(tiles, checks):
    def other(first, last, colour):
        for i in range(first, last + 1):            #@ walk
            if tiles[i] != colour:                  #@ compare
                return i                            #@ found
        return -1                                   #@ none

    return [other(*check) for check in checks]      #@ end
`,
        js: `
function findOtherTiles(tiles, checks) {
  const other = ([first, last, colour]) => {
    for (let i = first; i <= last; i++) {           //@ walk
      if (tiles[i] !== colour) return i;            //@ compare found
    }
    return -1;                                      //@ none
  };
  return checks.map(other);                         //@ end
}
`,
        java: `
class Solution {
  static int[] findOtherTiles(int[] tiles, int[][] checks) {
    int[] answers = new int[checks.length];
    for (int k = 0; k < checks.length; k++) answers[k] = other(tiles, checks[k]);
    return answers;                                 //@ end
  }

  private static int other(int[] tiles, int[] check) {
    for (int i = check[0]; i <= check[1]; i++) {    //@ walk
      if (tiles[i] != check[2]) return i;           //@ compare found
    }
    return -1;                                      //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int other(vector<int>& tiles, vector<int>& check) {
  for (int i = check[0]; i <= check[1]; i++) {      //@ walk
    if (tiles[i] != check[2]) return i;             //@ compare found
  }
  return -1;                                        //@ none
}

vector<int> findOtherTiles(vector<int>& tiles, vector<vector<int>>& checks) {
  vector<int> answers;
  for (auto& check : checks) answers.push_back(other(tiles, check));
  return answers;                                   //@ end
}
`,
      },
    },
    {
      id: 'note-the-nearest-other-one',
      name: 'Note the nearest other colour',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'For q checks. One walk along the row makes the notes, and a check looks at two places.',
      idea: [
        'Write down for each tile the nearest place to its left with another colour. If the tile just before has another colour, it is that one. If it has the same colour, its own note is right for this tile too. Tile 0 gets -1.',
        'For a check look at the last tile. If it is wrong, it is the answer. If it is right, jump to the place in its note: there lies a tile with another colour. If this place is before `first`, all tiles of the stretch are right.',
      ],
      right: 'Between a tile and the place in its note all tiles have its colour. So if the last tile is right and the note leads out of the stretch, every tile in it has the wanted colour. If the note stays inside, the tile there differs from the last one, and with it from the wanted colour.',
      use: 'When you only need one witness: look at a place that is easy to get, and jump from there over everything that is equal to it.',
      views: { tiles: ROW, other: { type: 'row', label: 'nearest other colour to the left' } },
      *steps({ tiles, checks }) {
        const other = [-1], out = []
        for (let i = 1; i < tiles.length; i++) other.push(tiles[i - 1] === tiles[i] ? other[i - 1] : i - 1)
        const changes = range(1, tiles.length).filter((i) => tiles[i] !== tiles[i - 1])
        const draw = (at, say, tone = {}, notes = {}, vars = {}, span) => ({ at, say, vars, tiles: { cells: tiles, tone, span: span ? { check: span } : {} }, other: { cells: other, tone: notes } })
        yield draw(['start', 'note'], changes.length ? `The colour changes at ${changes.length === 1 ? 'tile' : 'tiles'} ${list(changes)}. There the note is the tile just before, and the tiles that follow in the same colour copy it.` : 'The colour never changes. No tile has another colour to its left, so every note is -1.', { now: changes }, { now: changes })
        for (const [first, last, colour] of checks) {
          const head = `Check ${first} to ${last} for colour ${colour}: `, answer = tiles[last] !== colour ? last : other[last] >= first ? other[last] : -1, vars = { colour, answer }
          out.push(answer)
          if (answer === last) yield draw(['end-tile', 'there'], `${head}the last tile has ${tiles[last]}. It is wrong itself, so the answer is ${last}.`, { bad: [last] }, {}, vars, [first, last])
          else if (answer >= 0) yield draw(['end-tile', 'jump'], `${head}tile ${last} is right, and its note leads to ${answer}. This tile is inside and has ${tiles[answer]}.`, { good: range(answer + 1, last + 1), bad: [answer] }, { now: [last] }, vars, [first, last])
          else yield draw(['end-tile', 'jump'], `${head}tile ${last} is right, and its note ${other[last] < 0 ? 'says that no other colour comes before it' : `leads to ${other[last]}, which is outside`}. All tiles are right, the answer is -1.`, { good: range(first, last + 1) }, { now: [last] }, vars, [first, last])
        }
        yield draw('end', `All checks are done: ${list(out)}.`)
        return out
      },
      code: {
        python: `
def find_other_tiles(tiles, checks):
    other = [-1]                                    #@ start
    for i in range(1, len(tiles)):
        same = tiles[i - 1] == tiles[i]             #@ note
        other.append(other[i - 1] if same else i - 1)  #@ note
    answers = []
    for first, last, colour in checks:
        if tiles[last] != colour:                   #@ end-tile
            answers.append(last)                    #@ there
        else:
            place = other[last]                     #@ jump
            answers.append(place if place >= first else -1)  #@ jump
    return answers                                  #@ end
`,
        js: `
function findOtherTiles(tiles, checks) {
  const other = [-1];                               //@ start
  for (let i = 1; i < tiles.length; i++) {
    other.push(tiles[i - 1] === tiles[i] ? other[i - 1] : i - 1);  //@ note
  }
  return checks.map(([first, last, colour]) => {    //@ end
    if (tiles[last] !== colour) return last;        //@ end-tile there
    return other[last] >= first ? other[last] : -1;  //@ jump
  });
}
`,
        java: `
class Solution {
  static int[] findOtherTiles(int[] tiles, int[][] checks) {
    int[] other = new int[tiles.length];
    other[0] = -1;                                  //@ start
    for (int i = 1; i < tiles.length; i++) {
      other[i] = tiles[i - 1] == tiles[i] ? other[i - 1] : i - 1;  //@ note
    }
    int[] answers = new int[checks.length];
    for (int k = 0; k < checks.length; k++) {
      int first = checks[k][0], last = checks[k][1];
      if (tiles[last] != checks[k][2]) answers[k] = last;  //@ end-tile there
      else answers[k] = other[last] >= first ? other[last] : -1;  //@ jump
    }
    return answers;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> findOtherTiles(vector<int>& tiles, vector<vector<int>>& checks) {
  vector<int> other(tiles.size(), -1);              //@ start
  for (size_t i = 1; i < tiles.size(); i++) {
    other[i] = tiles[i - 1] == tiles[i] ? other[i - 1] : (int)i - 1;  //@ note
  }
  vector<int> answers;
  for (auto& check : checks) {
    int first = check[0], last = check[1];
    if (tiles[last] != check[2]) answers.push_back(last);  //@ end-tile there
    else answers.push_back(other[last] >= first ? other[last] : -1);  //@ jump
  }
  return answers;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Looks only at both ends', js: each('return tiles[last] !== colour ? last : tiles[first] !== colour ? first : -1;') },
    { name: 'Goes back by one tile only', js: each('return tiles[last] !== colour ? last : last > first && tiles[last - 1] !== colour ? last - 1 : -1;') },
    { name: 'Counts the place from the start of the stretch', js: each('return tiles.slice(first, last + 1).findIndex((t) => t !== colour);') },
    { name: 'Looks only for a change of colour', js: each('for (let i = first + 1; i <= last; i++) if (tiles[i] !== tiles[i - 1]) return tiles[i] !== colour ? i : i - 1;\n    return -1;') },
    { name: 'Jumps out of the stretch', js: jump({ answer: 'other[last]' }) },
    { name: 'Takes place 0 for nothing', js: jump({ answer: 'other[last] && other[last] >= first ? other[last] : -1' }) },
    { name: 'Gives the colour instead of the place', js: each('return tiles.slice(first, last + 1).find((t) => t !== colour) ?? -1;') },
  ],
  mistakes: [
    { title: 'The jump leads out of the stretch', text: 'The note knows nothing about `first`. Compare the place with it before you return it. If it is smaller, the stretch is fine.', wrong: 'Jumps out of the stretch', shows: { tiles: [9, 4, 4], checks: [[1, 2, 4]] } },
    { title: 'Place 0 is a place', text: 'In some languages 0 counts as “no”. Ask for `>= first`, not whether the note is there at all.', wrong: 'Takes place 0 for nothing', shows: { tiles: [5, 1, 1], checks: [[0, 2, 1]] } },
    { title: 'Comparing tiles only with each other', text: 'A stretch in one colour can still be wrong from end to end. At least one tile has to be compared with the colour of the check.', wrong: 'Looks only for a change of colour', shows: { tiles: [3, 3], checks: [[0, 1, 1]] } },
    { title: 'Looking at the ends only', text: 'If both ends are right, a wrong tile can still lie between them.', wrong: 'Looks only at both ends', shows: { tiles: [2, 6, 2], checks: [[0, 2, 2]] } },
  ],
  questions: [
    { q: 'How do you get the first wrong tile instead of any?', a: 'Make the notes the other way round: for each tile the nearest other colour to its right. Look at tile `first`. If it is right, its note is the first wrong tile, or it lies behind `last`.' },
    { q: 'Can smallest and largest value do it as well?', a: 'Yes. If the smallest and the largest number of the stretch both are the wanted colour, all tiles are right. Otherwise the place of one of them is an answer. That needs a table for both, which is more work than the notes.' },
    { q: 'What if tiles are exchanged between the checks?', a: 'One new tile can change the notes of a long run. Keep the places where the colour changes in a sorted set instead. An exchange touches two of them at most, and a check finds the nearest one in O(log n).' },
    { q: 'Why does the note not depend on the wanted colour?', a: 'It is used only when the last tile has exactly this colour. So “other than the last tile” and “other than wanted” mean the same there.' },
  ],
  related: ['is-the-range-in-order', 'value-that-fills-more-than-half-of-a-range', 'sum-of-every-second-place-in-a-range', 'how-often-does-a-value-occur-in-a-range'],
}
