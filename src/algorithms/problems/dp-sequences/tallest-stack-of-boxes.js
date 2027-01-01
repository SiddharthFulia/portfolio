const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lex = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
const fits = (x, y) => x[0] <= y[0] && x[1] <= y[1] && x[2] <= y[2]
const named = (box) => box.join('·')
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const columns = (boxes) => [0, 1, 2].map((r) => boxes.map((b) => b[r]))
const SIDES = ['small', 'middle', 'long']

export default {
  rank: 19018,
  title: 'Tallest stack of boxes',
  also: ['maximum height by stacking cuboids', 'box stacking problem', 'three-dimensional longest chain'],
  level: 'hard',
  sections: ['sorting'],
  parts: { 'dp-sequences': 'variations-of-lis' },
  tags: ['dynamic programming', 'sorting'],
  topics: ['dp-lis'],
  about: 'Turn the boxes as you like, but no box may lie on one that is smaller in any direction. How high can the stack get?',

  task: [
    'You pack a storeroom and want to stack boxes as high as possible. `boxes` has the three sides of each box. You may lay a box on any of its sides, so each side can be its width, its depth or its height. In the stack all sides stay parallel to each other.',
    'To keep the stack safe there is one rule for two boxes that lie on each other: the upper one is not wider, not deeper and not higher than the one right below it. Equal is fine.',
    'You need not use all boxes, and each one only once. Return the height of the tallest stack.',
  ],
  call: {
    name: 'tallestStack',
    takes: { boxes: { type: 'int[][]', label: 'Three sides of each box', min: 1, max: 100000, least: 1, upTo: 2000, most: 6 } },
    gives: 'int',
    valid: ({ boxes }) => (boxes.every((b) => b.length === 3) ? undefined : 'Each box needs three sides.'),
  },
  examples: [
    { in: { boxes: [[9, 1, 3], [8, 4, 2], [3, 7, 2], [3, 4, 6], [6, 9, 3]] }, out: 24, why: 'With the longest side up, 2·3·7 goes onto 2·4·8, and that onto 3·6·9. 7 + 8 + 9 = 24. Two sides of 2 above each other are allowed.' },
    { in: { boxes: [[2, 3, 9], [4, 5, 6]] }, out: 9, why: 'The first box is the longer one and the second the thicker one, however you turn them. Neither can lie on the other, so the stack is a single box.' },
    { in: { boxes: [[5, 2, 2], [2, 5, 2]] }, out: 10, why: 'Turned the same way, the two boxes are equal. One can stand on the other.' },
  ],
  limits: [
    { is: '1 to 2,000 boxes', so: 'There are 2 million pairs of boxes, and looking at each pair once is no problem. With six turns for each box it is 36 times as much.' },
    { is: 'Each side from 1 to 100,000', so: 'The highest stack of all has 200 million, which fits into 32 bits.' },
  ],
  hints: [
    'Suppose all boxes were already turned the right way. In which order would you go through them so that each box comes after all that can lie on it?',
    'Take a stack that keeps to the rule, and turn every box in it so that its longest side points up and its smallest to the left. Does the stack still keep to the rule? How high is it now?',
    'So one turn is enough: sort the three sides of each box. Then sort the boxes, and ask for each one which of the earlier stacks can stand on it.',
  ],
  asks: {
    views: { boxes: { type: 'grid', label: 'three sides of each box' } },
    *steps({ boxes }) {
      const n = boxes.length, row = [0, 1, 2], top = range(1, n + 1)
      const draw = (say, list, tone = {}, left) => ({ say, boxes: { rows: columns(list), top, ...(left && { left }), tone } })
      yield draw('Five boxes, each with its three sides. You may turn them as you like.', boxes)
      const turned = [[9, 1, 3], [2, 4, 8], [2, 3, 7], [3, 4, 6], [3, 6, 9]], left = ['wide', 'deep', 'high']
      yield draw('Box 3 on box 2: 2, 3, 7 is in no direction larger than 2, 4, 8. That is allowed.', turned, { good: row.flatMap((r) => [[r, 1], [r, 2]]) }, left)
      yield draw('Box 4 on box 2? It would be 3 wide, and box 2 is only 2 wide. Not allowed this way.', turned, { pair: [[1, 1], [1, 3], [2, 1], [2, 3]], bad: [[0, 1], [0, 3]] }, left)
      yield draw('Box 3 on box 2 on box 5: the heights are 7 + 8 + 9 = 24. No stack is higher. Return 24.', turned, { good: [[2, 1], [2, 2], [2, 4]], pair: [[0, 1], [0, 2], [0, 4], [1, 1], [1, 2], [1, 4]] }, left)
    },
  },
  hidden: [
    { name: 'One box', in: { boxes: [[3, 9, 5]] }, breaks: 'Reading the third number as the height. The box can stand on its end, and then it is 9 high.', catches: ['Never turns a box'] },
    { name: 'Each has to be turned', in: { boxes: [[2, 9, 4], [10, 3, 5]] }, breaks: 'Stacking the boxes as they come. Only 2·4·9 on 3·5·10 fits.', catches: ['Never turns a box'] },
    { name: 'Three cubes of one size', in: { boxes: [[4, 4, 4], [4, 4, 4], [4, 4, 4]] }, breaks: 'Asking for a smaller box each time, or trying all six turns of a cube and stacking it on itself. The stack is 12 high.', catches: ['Wants each box to be smaller', 'Stacks a box on itself'] },
    { name: 'One box with two equal sides', in: { boxes: [[6, 6, 2]] }, breaks: 'Two of the six turns look the same here. Whoever does not notice that it is the same box gets a stack of two.', catches: ['Stacks a box on itself'] },
    { name: 'The same smallest side', in: { boxes: [[1, 5, 6], [1, 2, 3]] }, breaks: 'Sorting by the smallest side only. Both have a 1, so the small box comes second, and nobody asks any more whether it fits on the first.', catches: ['Sorts by the smallest side only'] },
    { name: 'Height counts as well', in: { boxes: [[3, 4, 9], [5, 6, 7]] }, breaks: 'Comparing the base only. 3·4 fits onto 5·6, but 9 is higher than 7. However you turn them, one side is too long.', catches: ['Compares the base only'] },
    { name: 'The longest box is thin', in: { boxes: [[1, 1, 9], [5, 5, 8], [4, 4, 7]] }, breaks: 'Beginning with the largest box and adding what fits. The thin one of 9 carries nothing, the other two make 15.', catches: ['Takes the next box that fits'] },
    { name: 'None fits onto another', in: { boxes: [[1, 9, 9], [2, 8, 8], [3, 7, 7], [4, 6, 6]] }, breaks: 'Comparing one side or two. Each box is thicker than the one before and shorter in both other directions.', catches: ['Stacks a box on itself'] },
    { name: 'Three hundred boxes', make: (r) => ({ boxes: range(0, 300).map(() => r.ints(3, 1, 12)) }), breaks: 'Small mistakes with equal sides. Each length from 1 to 12 comes 75 times here on average.', catches: ['Wants each box to be smaller', 'Sorts by the smallest side only', 'Takes the next box that fits', 'Compares the base only'] },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Comparing all six turns of every box with all others in a slow language. That makes 72 million pairs.', catches: ['every-turn: python'] },
    { name: 'Largest size, all fit', size: 2000, make: (r, n) => ({ boxes: r.shuffle(range(0, n).map((i) => r.shuffle([3 * i + 1, 3 * i + 2, 3 * i + 3]))) }), want: ({ boxes }) => boxes.reduce((s, b) => s + Math.max(...b), 0), breaks: 'Following every possible stack on its own. Any choice of boxes is one here, so there are more than can ever be counted.', catches: ['every-turn: python', 'Never turns a box'] },
    { name: 'Highest stack of all', size: 2000, make: (r, n) => ({ boxes: range(0, n).map(() => [100000, 100000, 100000]) }), want: ({ boxes }) => boxes.length * 100000, breaks: 'Asking for a smaller box each time. All 2,000 cubes are equal, and each can carry the next.', catches: ['every-turn: python', 'Wants each box to be smaller'] },
  ],
  random: (r, n = null) => ({ boxes: range(0, n ?? r.int(1, 5)).map(() => r.ints(3, 1, n ? 100000 : 6)) }),
  worst: (n) => ({ boxes: range(0, n).map((i) => [3 * i + 3, 3 * i + 1, 3 * i + 2]) }),

  approaches: [
    {
      id: 'every-turn',
      name: 'Treat every turn as a box of its own',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each box has six turns, so 2,000 boxes give 12,000 entries and 72 million pairs. That is fine in a compiled language and too slow in Python.',
      idea: [
        'Write down each box in all its turns: which side is the width, which the depth, which the height. Then no box has to be turned any more, and two entries either fit onto each other or not.',
        'Sort the entries by the sum of their sides. What can lie on an entry has no larger side, so it has no larger sum and comes earlier. For each entry take the highest stack that can stand on it, and add its own height.',
        'An entry must not stand on another turn of the same box, so remember the number of the box as well.',
      ],
      right: 'Every stack is a row of entries, from the top down, in which each fits onto the next. The sums never fall in that row. For two equal entries either order is fine, because each fits onto the other. So every stack is found in the sorted list from left to right. Can a box turn up twice in one stack? Its two turns have the same sum, so everything between them is equal. But with equal sums all turns of one box stand together in the list. So its two turns would lie right on each other, and that is forbidden.',
      use: 'When a box may not be laid on every side, for example because of an arrow that has to point up. Then you write down only the turns that are allowed.',
      views: { turns: { type: 'grid', label: 'the six turns of one box' }, best: { type: 'row', label: 'highest stack with each box at the bottom', index: false } },
      *steps({ boxes }) {
        const list = [], order = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
        boxes.forEach((b, box) => { for (const o of order) list.push({ box, sides: o.map((i) => b[i]), sum: b[0] + b[1] + b[2] }) })
        list.sort((x, y) => x.sum - y.sum)
        const towers = [], onTop = [], best = Array(boxes.length).fill('')
        let tallest = 0
        const draw = (at, say, vars, now, tone, rowTone = {}) => ({ at, say, vars, turns: { rows: [...columns(now.map((i) => list[i].sides)), now.map((i) => towers[i] ?? '')], left: ['wide', 'deep', 'high', 'stack'], tone }, best: { cells: [...best], tone: rowTone } })
        const first = range(0, list.length).filter((i) => list[i].box === list[0].box)
        yield draw(['turn', 'order'], `${boxes.length === 1 ? '1 box' : `${boxes.length} boxes`} with six turns each, sorted by the sum of the sides. Here are the turns of the box with the smallest sum.`, {}, first, {})
        const done = new Set()
        for (let i = 0; i < list.length; i++) {
          let above = 0, pick = -1
          for (let j = 0; j < i; j++) if (list[j].box !== list[i].box && fits(list[j].sides, list[i].sides) && towers[j] > above) { above = towers[j]; pick = j }
          towers.push(above + list[i].sides[2]); onTop.push(pick)
          tallest = Math.max(tallest, towers[i])
          const box = list[i].box, mine = range(0, list.length).filter((k) => list[k].box === box)
          if (mine.at(-1) !== i || done.has(box)) continue
          done.add(box)
          const top = mine.reduce((m, k) => (towers[k] > towers[m] ? k : m), mine[0]), under = onTop[top]
          best[box] = towers[top]
          yield draw([...(mine.some((k) => onTop[k] >= 0) ? ['fit'] : []), 'stand'], `Box ${box + 1}. The turn ${named(list[top].sides)} is best: ${under < 0 ? `nothing fits onto it, so ${towers[top]}` : `the stack of ${towers[under]} on box ${list[under].box + 1} fits onto it, ${towers[under]} + ${list[top].sides[2]} = ${towers[top]}`}.`, { tallest }, mine, { good: range(0, 4).map((r) => [r, mine.indexOf(top)]) }, { now: [box], ...(under < 0 ? {} : { pair: [list[under].box] }) })
        }
        yield draw('end', `The highest stack has ${tallest}. In every best turn the longest side was the height. That can’t be chance.`, { tallest }, range(0, list.length).filter((i) => list[i].box === best.indexOf(tallest)), {}, { good: [best.indexOf(tallest)] })
        return tallest
      },
      code: {
        python: `
from itertools import permutations

def tallest_stack(boxes):
    turns = []
    for box, sides in enumerate(boxes):
        for wide, deep, high in permutations(sides):
            turns.append((sum(sides), box, wide, deep, high))  #@ turn
    turns.sort()                                       #@ order
    towers = []
    for _, box, wide, deep, high in turns:
        above = 0
        for (_, b, w, d, h), tower in zip(turns, towers):
            if tower > above and w <= wide and d <= deep and h <= high and b != box:
                above = tower                          #@ fit
        towers.append(above + high)                    #@ stand
    return max(towers)                                 #@ end
`,
        js: `
function tallestStack(boxes) {
  const turns = [];
  boxes.forEach(([a, b, c], box) => {
    const all = [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]];
    for (const sides of all) turns.push([...sides, box, a + b + c]);  //@ turn
  });
  turns.sort((x, y) => x[4] - y[4]);                   //@ order
  const column = (k) => Int32Array.from(turns, (turn) => turn[k]);
  const wide = column(0), deep = column(1), high = column(2), of = column(3);
  const towers = new Int32Array(turns.length);
  let tallest = 0;
  for (let i = 0; i < turns.length; i++) {
    const w = wide[i], d = deep[i], h = high[i];
    let above = 0;
    for (let j = 0; j < i; j++) {
      if (towers[j] > above && wide[j] <= w && deep[j] <= d && high[j] <= h) {
        if (of[j] !== of[i]) above = towers[j];        //@ fit
      }
    }
    towers[i] = above + h;                             //@ stand
    tallest = Math.max(tallest, above + h);
  }
  return tallest;                                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int tallestStack(int[][] boxes) {
    int[][] orders = {{0, 1, 2}, {0, 2, 1}, {1, 0, 2}, {1, 2, 0}, {2, 0, 1}, {2, 1, 0}};
    List<int[]> list = new ArrayList<>();
    for (int box = 0; box < boxes.length; box++) {
      int[] s = boxes[box];
      for (int[] o : orders) {
        list.add(new int[] {s[o[0]], s[o[1]], s[o[2]], box, s[0] + s[1] + s[2]});  //@ turn
      }
    }
    list.sort((x, y) -> x[4] - y[4]);                  //@ order
    int n = list.size(), tallest = 0;
    int[] wide = new int[n], deep = new int[n], high = new int[n], of = new int[n];
    int[] towers = new int[n];
    for (int i = 0; i < n; i++) {
      int[] t = list.get(i);
      wide[i] = t[0];
      deep[i] = t[1];
      high[i] = t[2];
      of[i] = t[3];
      int above = 0;
      for (int j = 0; j < i; j++) {
        if (towers[j] > above && wide[j] <= t[0] && deep[j] <= t[1] && high[j] <= t[2]) {
          if (of[j] != t[3]) above = towers[j];        //@ fit
        }
      }
      towers[i] = above + t[2];                        //@ stand
      tallest = Math.max(tallest, towers[i]);
    }
    return tallest;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

int tallestStack(vector<vector<int>> boxes) {
  const int orders[6][3] = {{0, 1, 2}, {0, 2, 1}, {1, 0, 2},
                            {1, 2, 0}, {2, 0, 1}, {2, 1, 0}};
  vector<array<int, 5>> turns;
  for (int box = 0; box < (int)boxes.size(); box++) {
    const vector<int>& s = boxes[box];
    for (auto& o : orders) {
      turns.push_back({s[0] + s[1] + s[2], box, s[o[0]], s[o[1]], s[o[2]]});  //@ turn
    }
  }
  sort(turns.begin(), turns.end());                    //@ order
  vector<int> towers(turns.size());
  int tallest = 0;
  for (size_t i = 0; i < turns.size(); i++) {
    const auto& t = turns[i];
    int above = 0;
    for (size_t j = 0; j < i; j++) {
      const auto& u = turns[j];
      if (towers[j] > above && u[2] <= t[2] && u[3] <= t[3] && u[4] <= t[4]) {
        if (u[1] != t[1]) above = towers[j];           //@ fit
      }
    }
    towers[i] = above + t[4];                          //@ stand
    tallest = max(tallest, towers[i]);
  }
  return tallest;                                      //@ end
}
`,
      },
    },
    {
      id: 'longest-side-up',
      name: 'Stand every box on its end',
      time: 'O(n²)', space: 'O(n)',
      cost: '2,000 boxes make 2 million pairs, each with two comparisons. The six turns are gone, and with them 35 of 36 steps.',
      idea: [
        'Turn every box so that its smallest side is the width, the middle one the depth and the longest one the height. In the code that is just sorting the three numbers.',
        'Any stack that keeps to the rule still does so after that, and no box gets lower. So the other turns are never needed.',
        'Now sort the boxes, by the smallest side first, then by the middle one, then by the longest. What can lie on a box stands before it. For each box take the highest earlier stack that fits onto it, and add its own height.',
      ],
      right: 'Say A lies on B in some turn. Then each side of B covers a side of A. The smallest side of B covers some side of A, so it is no shorter than the smallest of A. The longest of B is no shorter than any side of A. And the two smaller sides of B cover two sides of A, the longer of which is at least the middle one. So small, middle and long fit as well, and the heights can only grow. In the sorted list A comes before B or is equal to it. So every stack reads from left to right, and the loop tries each box that may lie on B.',

      use: 'Whenever things may be turned or their parts may be swapped. Bring each one into a fixed order first, and ask whether that loses anything.',
      views: { boxes: { type: 'grid', label: 'boxes, and the highest stack on each' } },
      *steps({ boxes }) {
        const n = boxes.length, stacks = [], under = []
        let list = boxes.map((b) => [...b])
        const draw = (at, say, vars, tone = {}, arrows = [], left = [...SIDES, 'stack']) => ({ at, say, vars, boxes: { rows: [...columns(list), range(0, n).map((i) => stacks[i] ?? '')], top: range(1, n + 1), left, tone, arrows } })
        yield draw([], 'The boxes as they come, each with its three sides in any order.', {}, {}, [], ['side', 'side', 'side', 'stack'])
        list = list.map((b) => b.sort((x, y) => x - y))
        yield draw('turn', 'Sort the sides within each box. The longest one is its height from now on.', {}, { now: range(0, n).map((i) => [2, i]) })
        list = [...list].sort(lex)
        yield draw('order', 'Sort the boxes: by the smallest side, then the middle one, then the longest. Now only earlier boxes can lie on a box.', {}, { now: range(0, n).map((i) => [0, i]) })
        let tallest = 0
        for (let i = 0; i < n; i++) {
          let above = 0, pick = -1
          const tried = []
          for (let j = 0; j < i; j++) if (fits(list[j], list[i])) { tried.push(j); if (stacks[j] > above) { above = stacks[j]; pick = j } }
          stacks.push(above + list[i][2]); under.push(pick)
          tallest = Math.max(tallest, stacks[i])
          const no = range(0, i).filter((j) => !tried.includes(j)), why = no.map((j) => [list[j][1] > list[i][1] ? 1 : 2, j])
          const reason = no.length ? `${spoken(no.map((j) => named(list[j])))} ${no.length === 1 ? 'is' : 'are'} too ${[...new Set(why.map(([r]) => (r === 1 ? 'deep' : 'high')))].join(' or too ')}. ` : ''
          const end = i === 0 ? `Nothing comes before ${named(list[0])}, so it stands alone: ${stacks[0]}.` : pick < 0 ? `So ${named(list[i])} stands alone: ${stacks[i]}.` : `The best stack for ${named(list[i])} ends with ${named(list[pick])}: ${above} + ${list[i][2]} = ${stacks[i]}.`
          yield draw([...(tried.length ? ['fit'] : []), 'stand'], `${reason}${end}`, { above, tallest }, { now: range(0, 4).map((r) => [r, i]), bad: why, ...(pick < 0 ? {} : { good: [[3, pick]] }) }, pick < 0 ? [] : [[[3, pick], [3, i]]])
        }
        const way = []
        for (let i = stacks.indexOf(tallest); i >= 0; i = under[i]) way.unshift(i)
        yield draw('end', `The highest stack, from the top down: ${way.map((i) => named(list[i])).join(', ')}. ${way.length > 1 ? `${way.map((i) => list[i][2]).join(' + ')} = ${tallest}.` : `It is ${tallest} high.`}`, { tallest }, { good: way.flatMap((i) => range(0, 4).map((r) => [r, i])) })
        return tallest
      },
      code: {
        python: `
def tallest_stack(boxes):
    boxes = [sorted(box) for box in boxes]             #@ turn
    boxes.sort()                                       #@ order
    stacks = []
    for _, deep, high in boxes:
        above = 0
        for (_, d, h), stack in zip(boxes, stacks):
            if d <= deep and h <= high and stack > above:
                above = stack                          #@ fit
        stacks.append(above + high)                    #@ stand
    return max(stacks)                                 #@ end
`,
        js: `
function tallestStack(boxes) {
  const sorted = boxes.map((box) => [...box].sort((a, b) => a - b));  //@ turn
  sorted.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);  //@ order
  const stacks = [];
  let tallest = 0;
  for (const [, deep, high] of sorted) {
    let above = 0;
    for (let i = 0; i < stacks.length; i++) {
      if (sorted[i][1] <= deep && sorted[i][2] <= high) {
        above = Math.max(above, stacks[i]);            //@ fit
      }
    }
    stacks.push(above + high);                         //@ stand
    tallest = Math.max(tallest, above + high);
  }
  return tallest;                                      //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.Comparator;

class Solution {
  static int tallestStack(int[][] boxes) {
    for (int[] box : boxes) Arrays.sort(box);          //@ turn
    Arrays.sort(boxes, Comparator.<int[]>comparingInt(b -> b[0])  //@ order
        .thenComparingInt(b -> b[1]).thenComparingInt(b -> b[2]));  //@ order
    int[] stacks = new int[boxes.length];
    int tallest = 0;
    for (int i = 0; i < boxes.length; i++) {
      int above = 0;
      for (int j = 0; j < i; j++) {
        if (boxes[j][1] <= boxes[i][1] && boxes[j][2] <= boxes[i][2]) {
          above = Math.max(above, stacks[j]);          //@ fit
        }
      }
      stacks[i] = above + boxes[i][2];                 //@ stand
      tallest = Math.max(tallest, stacks[i]);
    }
    return tallest;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int tallestStack(vector<vector<int>> boxes) {
  for (auto& box : boxes) sort(box.begin(), box.end());  //@ turn
  sort(boxes.begin(), boxes.end());                    //@ order
  vector<int> stacks(boxes.size());
  int tallest = 0;
  for (size_t i = 0; i < boxes.size(); i++) {
    int above = 0;
    for (size_t j = 0; j < i; j++) {
      if (boxes[j][1] <= boxes[i][1] && boxes[j][2] <= boxes[i][2]) {
        above = max(above, stacks[j]);                 //@ fit
      }
    }
    stacks[i] = above + boxes[i][2];                   //@ stand
    tallest = max(tallest, stacks[i]);
  }
  return tallest;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never turns a box',
      js: `
function tallestStack(boxes) {
  const list = [...boxes].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const stacks = [];
  for (const [, deep, high] of list) {
    let above = 0;
    stacks.forEach((stack, i) => {
      if (list[i][1] <= deep && list[i][2] <= high) above = Math.max(above, stack);
    });
    stacks.push(above + high);
  }
  return Math.max(...stacks);
}
`,
    },
    {
      name: 'Wants each box to be smaller',
      js: `
function tallestStack(boxes) {
  const list = boxes.map((box) => [...box].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
  const stacks = [];
  for (const [wide, deep, high] of list) {
    let above = 0;
    stacks.forEach((stack, i) => {
      const [w, d, h] = list[i];
      if (w < wide && d < deep && h < high) above = Math.max(above, stack);
    });
    stacks.push(above + high);
  }
  return Math.max(...stacks);
}
`,
    },
    {
      name: 'Takes the next box that fits',
      js: `
function tallestStack(boxes) {
  const list = boxes.map((box) => [...box].sort((a, b) => a - b));
  list.sort((a, b) => b[2] - a[2] || b[1] - a[1] || b[0] - a[0]);
  let top = list[0], height = 0;
  for (const box of list) {
    if (box[0] <= top[0] && box[1] <= top[1] && box[2] <= top[2]) {
      height += box[2];
      top = box;
    }
  }
  return height;
}
`,
    },
    {
      name: 'Compares the base only',
      js: `
function tallestStack(boxes) {
  const list = boxes.map((box) => [...box].sort((a, b) => a - b));
  list.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const stacks = [];
  for (const [, deep, high] of list) {
    let above = 0;
    stacks.forEach((stack, i) => { if (list[i][1] <= deep) above = Math.max(above, stack); });
    stacks.push(above + high);
  }
  return Math.max(...stacks);
}
`,
    },
    {
      name: 'Sorts by the smallest side only',
      js: `
function tallestStack(boxes) {
  const list = boxes.map((box) => [...box].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
  const stacks = [];
  for (const [, deep, high] of list) {
    let above = 0;
    stacks.forEach((stack, i) => {
      if (list[i][1] <= deep && list[i][2] <= high) above = Math.max(above, stack);
    });
    stacks.push(above + high);
  }
  return Math.max(...stacks);
}
`,
    },
    {
      name: 'Stacks a box on itself',
      js: `
function tallestStack(boxes) {
  const list = [];
  for (const [a, b, c] of boxes) {
    list.push([a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]);
  }
  list.sort((x, y) => x[0] + x[1] + x[2] - y[0] - y[1] - y[2]);
  const stacks = [];
  for (const [wide, deep, high] of list) {
    let above = 0;
    for (let i = 0; i < stacks.length; i++) {
      const [w, d, h] = list[i];
      if (w <= wide && d <= deep && h <= high) above = Math.max(above, stacks[i]);
    }
    stacks.push(above + high);
  }
  return Math.max(...stacks);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the sides in the order they come', text: 'The numbers say how long the sides are, not which one points up. Two boxes that fit well look as if they did not, just because one of them lies on its side.', wrong: 'Never turns a box', shows: { boxes: [[2, 9, 4], [10, 3, 5]] } },
    { title: 'Leaving the height out of the comparison', text: 'In many stacking puzzles only the base has to be smaller. Here the rule speaks of all three directions, and it is this rule that makes the longest side the right height. Without it a flat box could be worth more.', wrong: 'Compares the base only', shows: { boxes: [[3, 4, 9], [5, 6, 7]] } },
    { title: 'Sorting by one side', text: 'With equal smallest sides the order of the rest is left to chance, and a box can stand behind one that it fits onto. The comparison has to go on to the second side and the third.', wrong: 'Sorts by the smallest side only', shows: { boxes: [[1, 5, 6], [1, 2, 3]] } },
    { title: 'Using one box twice', text: 'With all six turns in the list a box with two equal sides stands there twice in the same turn. The two copies fit onto each other, so the number of the box has to be compared too.', wrong: 'Stacks a box on itself', shows: { boxes: [[6, 6, 2]] } },
    { title: 'Building from the largest box down', text: 'The box with the longest side may be thin and carry nothing. Which box belongs at the bottom shows only when all stacks are compared.', wrong: 'Takes the next box that fits', shows: { boxes: [[1, 1, 9], [5, 5, 8], [4, 4, 7]] } },
  ],
  questions: [
    { q: 'Can I sort by volume instead?', a: 'Yes, if you then still compare the sides. A box that fits onto another one has no larger volume, and with equal volume the two are equal. With sides up to 100,000 the volume needs 64 bits, and JavaScript can’t hold all of them exactly. The sum of the sides does the same job in 32 bits.' },
    { q: 'Why is the longest side always the right height?', a: 'Because the rule treats all three directions alike. Any allowed stack can be turned box by box into one where the longest sides point up, and it stays allowed. If only the base counted, this would be wrong.' },
    { q: 'Is there a way faster than comparing all pairs?', a: 'Yes, in about n times the square of log n: split the sorted list into halves again and again, and carry the best stacks from the left half to the right one with a tree over the longest sides. For 2,000 boxes the two loops are quicker to write and fast enough.' },
    { q: 'How do I find out which boxes are in the stack?', a: 'Write down for each box which one lies on it in its best stack. Then begin with the box that has the highest stack and follow these notes up.' },
    { q: 'How is this related to the longest increasing subsequence?', a: 'It is the same table: for each entry the best row that ends with it. There one number has to grow, here two after the sorting, and instead of 1 each entry adds its height.' },
  ],
  related: ['longest-row-of-nested-cards', 'longest-increasing-subsequence', 'largest-sum-of-a-rising-selection', 'longest-chain-of-divisors'],
}
