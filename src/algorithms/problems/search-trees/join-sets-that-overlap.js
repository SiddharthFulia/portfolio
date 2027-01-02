const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const buttons = (n) => (n === 1 ? 'one button' : n ? `${n} buttons` : 'no button')
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
// How many numbers of a sorted list are smaller than x
const below = (row, x) => row.filter((size) => size < x).length
// The boxes as a table, one line for each. tone gives for each colour the cells as [box, first, behind the last].
const table = (rows, tone = {}) => {
  const wide = Math.max(3, ...rows.map((row) => row.length))
  return {
    left: rows.map((_, i) => `box ${i}`), rows: rows.map((row) => range(0, wide).map((x) => row[x] ?? '')),
    tone: Object.fromEntries(Object.entries(tone).map(([t, parts]) => [t, parts.flatMap(([box, from, to]) => range(from, to).map((x) => [box, x]))])),
  }
}
// The trees of all boxes, made by the same rules as in the code. `ran` holds the names of the lines that ran.
const forest = (boxes) => {
  const sizes = inOrder(new Set(boxes.flat())), left = [0], right = [0], count = [0], ran = new Set()
  let half = 1
  while (half * 2 <= sizes.length) half *= 2
  const fresh = () => { left.push(0); right.push(0); return count.push(0) - 1 }
  const placeOf = (x) => below(sizes, x)
  const grow = (box) => {
    const top = fresh()
    for (const size of box) {
      const place = placeOf(size)
      let node = top
      count[node]++
      for (let part = half; part; part >>= 1) { const side = place & part ? right : left; if (!side[node]) side[node] = fresh(); node = side[node]; count[node]++ }
    }
    return top
  }
  const lay = (a, b) => {
    if (!a || !b) { if (a || b) ran.add('over'); return a || b }
    ran.add('both')
    count[a] += count[b]
    left[a] = lay(left[a], left[b]); right[a] = lay(right[a], right[b])
    return a
  }
  const cut = (node, part, place) => {
    if (!node) return 0
    const other = fresh()
    if (!part) { ran.add('leaf'); count[other] = count[node] } else {
      if (place & part) { ran.add('down'); right[other] = cut(right[node], part >> 1, place) } else { ran.add('whole'); right[other] = right[node]; right[node] = 0; left[other] = cut(left[node], part >> 1, place) }
      count[other] = count[left[other]] + count[right[other]]
    }
    count[node] -= count[other]
    return other
  }
  // One tree, or two laid on each other. toneOf gets the nodes of both, and the first place and the one behind the last.
  const draw = (a, b, toneOf) => {
    const nodes = a || b ? [[a, b, half, 0]] : [], cells = [], kids = [], notes = {}, tone = {}
    for (const [i, [a, b, part, place]] of nodes.entries()) {
      cells.push(count[a] + count[b])
      if (!part) notes[i] = `${sizes[place]}`
      kids.push(part ? [[left[a], left[b], place], [right[a], right[b], place + part]].map(([a, b, place]) => (a || b ? nodes.push([a, b, part >> 1, place]) - 1 : null)) : [null, null])
      const t = toneOf(a, b, place, place + Math.max(1, 2 * part))
      if (t) (tone[t] ??= []).push(i)
    }
    return { cells, kids, root: nodes.length ? 0 : [], notes, tone }
  }
  return { sizes, half, left, right, count, ran, placeOf, grow, lay, cut, draw }
}
// Steps that cut the one large box in the middle and pour the lower part over the upper one, again and again
const backAndForth = (n, middle, last, next) => {
  const steps = []
  for (let round = 1; steps.length < n; round++) {
    steps.push([2, last, middle(round)], [1, next, last])
    last = next++
    if (round % 10 === 0) steps.push([3, last, middle(round)])
  }
  return [...steps.slice(0, n), [3, last, middle(0)]]
}

export default {
  rank: 13019,
  title: 'Join sets that overlap',
  known: ['segment tree merging', 'segment tree splitting'],
  also: ['merge and split segment trees', 'mergeable ordered sets', 'split and merge sorted multisets', 'small to large with splits'],
  level: 'very hard',
  sections: ['tree-techniques', 'offline-methods'],
  parts: { 'search-trees': 'trees-that-split-and-join' },
  tags: ['tree', 'segment tree', 'divide and conquer', 'recursion', 'binary search'],
  topics: ['segment-trees', 'balanced-trees'],
  about: 'A tailor pours boxes of buttons together and parts them again by size. In between he asks how many small ones a box holds.',

  task: [
    'A tailor keeps his buttons in boxes, numbered from 0 on. `boxes[i]` holds the sizes of the buttons in box `i`, in any order, and a size may come several times. Then there are `steps`, each of three numbers.',
    '`[1, a, b]` pours box `b` into box `a`. Box `b` is empty afterwards and may be used again. `[2, a, x]` takes all buttons of size `x` and larger out of box `a` and puts them into a new box. It gets the next free number, even if nothing goes into it. `[3, a, x]` asks how many buttons in box `a` are smaller than `x`.',
    'Return the answers in the order of the questions.',
  ],
  call: {
    name: 'countButtons',
    takes: {
      boxes: { type: 'int[][]', label: 'Sizes in each box', min: 1, max: 200000, least: 1, upTo: 10000, most: 4 },
      steps: { type: 'int[][]', label: 'Steps', min: 0, max: 200000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
    valid({ boxes, steps }) {
      const all = boxes.reduce((sum, box) => sum + box.length, 0)
      let there = boxes.length
      if (all < 1 || all > 50000) return 'There have to be 1 to 50,000 buttons in all.'
      for (const step of steps) {
        const [kind, a, x] = step
        if (step.length !== 3 || kind < 1 || kind > 3) return 'Each step has three numbers, and the first one is 1, 2 or 3.'
        if (a >= there || (kind === 1 && x >= there)) return `There is no box ${a >= there ? a : x} at this step. The numbers go from 0 to ${there - 1}.`
        if (kind === 1 && a === x) return 'A box cannot be poured into itself.'
        if (kind > 1 && (x < 1 || x > 200000)) return 'The size in a step is between 1 and 200,000.'
        if (kind === 2) there++
      }
    },
  },
  examples: [
    { in: { boxes: [[12, 18, 25, 31], [15, 18, 28]], steps: [[1, 0, 1], [3, 0, 25], [2, 0, 18], [3, 0, 99], [3, 2, 28]] }, out: [4, 2, 3], why: 'Poured together, box 0 holds 12, 15, 18, 18, 25, 28 and 31. Four of them are smaller than 25. Then all from 18 on go to the new box 2. Box 0 keeps 12 and 15, and in box 2 the sizes 18, 18 and 25 are smaller than 28.' },
    { in: { boxes: [[40, 10], [], [30]], steps: [[2, 0, 50], [1, 1, 2], [2, 1, 20], [3, 4, 31], [1, 3, 0], [3, 3, 50]] }, out: [1, 2], why: 'Nothing in box 0 has size 50, but the empty box 3 is there all the same. So the next cut makes box 4, and it gets the 30. At the end 40 and 10 are poured into box 3.' },
    { in: { boxes: [[7, 7, 7]], steps: [[3, 0, 7], [2, 0, 7], [3, 0, 8], [3, 1, 8]] }, out: [0, 0, 3], why: 'No button is smaller than 7. The cut at 7 takes all three along, since the size itself belongs to the new box.' },
  ],
  limits: [
    { is: '1 to 10,000 boxes with 50,000 buttons in all at most', so: 'They can all end up in one box. To touch each of them in every step makes 5 billion moves.', met: ({ boxes }) => boxes.length === 10000 && boxes.flat().length === 50000 },
    { is: '1 to 100,000 steps', so: 'Joining and cutting may come in turns, so nothing that was done is done for good.' },
    { is: 'Sizes from 1 to 200,000', so: 'All of them are known from the beginning. They can be sorted once and replaced by their places.', met: ({ boxes }) => boxes.flat().includes(200000) },
  ],
  hints: [
    'What would be quick if the two boxes did not overlap, say one has all sizes below 20 and the other all from 20 on? In which parts of the range is it like that with two boxes that do overlap?',
    'Give each box a tree that halves the range of all sizes again and again, and let each node count its buttons. Two such trees cut the range at the same spots, so they can be laid on each other.',
    'Count how often two nodes can be laid on each other. Each time one of them is gone. How many new nodes can a cut make?',
  ],
  asks: {
    views: { boxes: { type: 'grid', label: 'one line for each box, smallest button first', look: 'table' } },
    *steps({ boxes }) {
      const [a, b] = boxes.map(inOrder), all = inOrder([...a, ...b])
      yield { say: 'Two boxes. Their sizes lie in each other like two combs, and size 18 is in both.', boxes: table([a, b], { pair: [[0, 1, 2], [1, 1, 2]] }) }
      yield { say: 'Box 1 is poured into box 0. All seven buttons are in there now, size 18 twice.', boxes: table([all, []], { now: [[0, 0, 7]] }) }
      yield { say: 'How many are smaller than 25? Four of them: 12, 15 and two of size 18.', boxes: table([all, []], { good: [[0, 0, 4]] }) }
      yield { say: 'Then box 0 is cut at 18. All from this size on move to a new box, which gets number 2.', boxes: table([all.slice(0, 2), [], all.slice(2)], { kept: [[0, 0, 2]], now: [[2, 0, 5]] }) }
      yield { say: 'No size reaches 99. So the next answer counts all that is left in box 0, and that is 2.', boxes: table([all.slice(0, 2), [], all.slice(2)], { good: [[0, 0, 2]] }) }
      yield { say: 'In box 2 three buttons are smaller than 28. The button of size 28 does not count.', boxes: table([all.slice(0, 2), [], all.slice(2)], { good: [[2, 0, 3]], bad: [[2, 3, 4]] }) }
    },
  },
  hidden: [
    { name: 'One question only', in: { boxes: [[6, 2, 4]], steps: [[3, 0, 5]] }, breaks: 'Taking the boxes as sorted. The sizes come in any order, and here 2 and 4 are smaller than 5.' },
    { name: 'A single button', in: { boxes: [[7]], steps: [[3, 0, 7], [3, 0, 8], [2, 0, 7], [3, 0, 8], [3, 1, 8]] }, breaks: 'Being unsure about the size itself. 7 is not smaller than 7, and a cut at 7 takes it along.', catches: ['Counts the size itself as smaller', 'Leaves the size itself in the old box'] },
    { name: 'Like two combs', in: { boxes: [[1, 3, 5, 7], [2, 4, 6, 8]], steps: [[1, 0, 1], [3, 0, 4], [3, 0, 8]] }, breaks: 'Putting one list behind the other. Each button of box 1 belongs between two of box 0.', catches: ['Puts one list behind the other'] },
    { name: 'The same sizes in both', in: { boxes: [[5, 9], [9, 5]], steps: [[1, 1, 0], [3, 1, 9], [3, 1, 10]] }, breaks: 'Keeping each size once. There are two buttons of size 5 and two of size 9 afterwards.', catches: ['Counts equal sizes only once'] },
    { name: 'An empty box is used again', in: { boxes: [[2, 4], [6], [8]], steps: [[1, 0, 1], [1, 1, 2], [3, 1, 9], [3, 0, 9]] }, breaks: 'Leaving the buttons in box 1 after it was poured out. When 8 comes in, it is the only one there.', catches: ['Leaves the poured box full'] },
    { name: 'A new box with nothing in it', in: { boxes: [[3, 4]], steps: [[2, 0, 9], [2, 0, 4], [3, 2, 5], [3, 1, 5]] }, breaks: 'Giving no number to the empty box. The first cut makes box 1, so the button of size 4 is in box 2.', catches: ['Gives no number to an empty new box'] },
    { name: 'Asked above the cut', in: { boxes: [[10, 20, 30, 40]], steps: [[2, 0, 30], [3, 0, 50], [3, 1, 50], [3, 1, 30]] }, breaks: 'Keeping the old counts after a cut. Only 10 and 20 are left in box 0.', catches: ['Keeps the old counts after a cut', 'Leaves the size itself in the old box'] },
    { name: 'Cut and poured back', in: { boxes: [[1, 2, 3, 4, 5, 6]], steps: [[2, 0, 4], [1, 1, 0], [3, 1, 5], [3, 0, 9]] }, breaks: 'Expecting the larger sizes in the box that is poured. Here the smaller ones come second.', catches: ['Puts one list behind the other', 'Leaves the poured box full'] },
    { name: 'Three cuts of one box', in: { boxes: [[8, 7, 6, 5, 4, 3, 2, 1]], steps: [[2, 0, 7], [2, 0, 5], [2, 0, 3], [1, 1, 3], [3, 1, 5], [3, 1, 9], [3, 0, 9]] }, breaks: 'Mixing up the numbers of the new boxes, or counting buttons that left with an earlier cut.', catches: ['Keeps the old counts after a cut', 'Puts one list behind the other'] },
    { name: 'All of one size', in: { boxes: [[5, 5, 5], [5, 5]], steps: [[1, 0, 1], [3, 0, 5], [2, 0, 5], [3, 0, 6], [3, 2, 6]] }, breaks: 'Keeping one button for each size. All five go to box 2 together, and none stays behind.', catches: ['Counts equal sizes only once', 'Leaves the size itself in the old box'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Mistakes that need many boxes and many steps. Thousands of new boxes come up, and lots of them are empty.' },
    { name: 'Largest size, cut and joined in turns', size: 100000, make: 'worst', breaks: 'Going through all 50,000 buttons for each join. After every cut the work begins anew.', catches: ['sorted-lists'] },
    { name: 'Largest size, joined in pairs', size: 100000, make: (r, n) => {
      const half = Math.max(2, n >> 1), many = Math.max(2, Math.floor(n / 10)), boxes = r.list(many, () => []), steps = []
      r.shuffle(range(0, half)).forEach((i, k) => boxes[k % many].push(4 * i + 4))
      let alive = range(0, many)
      while (alive.length > 1 && steps.length < n - 1) {
        for (let i = 0; i + 1 < alive.length && steps.length < n - 1; i += 2) steps.push([1, alive[i], alive[i + 1]])
        alive = alive.filter((_, i) => i % 2 === 0)
      }
      return { boxes, steps: [...steps, ...backAndForth(n - 1 - steps.length, () => r.int(1, Math.min(200000, 4 * half)), alive[0], many)] }
    }, breaks: 'Pouring every button on its own. 10,000 boxes become one, and then this one is cut 45,000 times.', catches: ['sorted-lists'] },
    { name: 'Largest size, the same in every box', size: 100000, make: (r, n) => {
      const many = Math.min(10, Math.max(2, n >> 2)), each = Math.max(1, Math.floor((n >> 1) / many))
      return { boxes: r.list(many, () => range(1, each + 1)), steps: [...range(1, many).map((i) => [1, 0, i]), ...backAndForth(Math.max(1, n - many), () => r.int(1, each), 0, many)].slice(0, n) }
    }, breaks: 'Going through all buttons for each join, although there are only 5,000 sizes. Each of them is there ten times.', catches: ['sorted-lists'] },
  ],
  random(r, n) {
    const few = n === undefined, all = few ? r.int(1, 9) : Math.max(1, n >> 1), many = few ? r.int(1, 3) : Math.max(1, Math.min(300, all >> 3)), most = few ? 9 : 200000, long = few ? r.int(2, 8) : n
    const boxes = r.list(many, () => []), steps = []
    for (let i = 0; i < all; i++) r.pick(boxes).push(r.int(1, most))
    for (let i = 0, there = many; i < long; i++) {
      const kind = i === long - 1 ? 3 : r.int(1, 3), a = r.chance(0.7) ? r.int(0, Math.min(there, many) - 1) : r.int(0, there - 1)
      if (kind === 1 && there > 1) steps.push([1, a, (a + r.int(1, there - 1)) % there])
      else steps.push([kind === 1 ? 2 : kind, a, r.int(1, most)])
      if (steps.at(-1)[0] === 2) there++
    }
    return { boxes, steps }
  },
  worst(n) {
    const all = Math.max(2, n >> 1)
    return { boxes: [0, 1].map((rest) => range(1, all + 1).filter((size) => size % 2 === rest)), steps: [[1, 0, 1], ...backAndForth(n - 2, (i) => (all >> 1) + (i % 3), 0, 2)] }
  },

  approaches: [
    {
      id: 'sorted-lists',
      name: 'Keep a sorted list for each box',
      time: 'O(n log n + q · n)', space: 'O(n)', growth: false,
      cost: 'With n buttons and q steps: a question takes 16 looks. But to merge two lists each button in them is moved once. If one box holds all 50,000 and is cut and joined in turns, these are 2.5 billion moves.',
      idea: [
        'Sort each box once. Then a question is a binary search, and a cut takes the end of the list away.',
        'To pour one box into another, merge the two sorted lists: compare the first button of both and take the smaller one, until both are used up.',
      ],
      right: 'Each list stays sorted, since merging keeps the order and a part of a sorted list is sorted as well. So the place that the binary search finds is the number of smaller buttons in the box.',
      use: 'For a few thousand buttons, or if boxes are joined only now and then. Sorted lists need little memory and are quick to read.',
      views: { boxes: { type: 'grid', label: 'one sorted list for each box', look: 'table' } },
      *steps({ boxes, steps }) {
        const rows = boxes.map(inOrder), answers = []
        yield { at: 'sort', say: 'Sort the buttons of each box by size.', vars: { answers: [...answers] }, boxes: table(rows) }
        for (const [kind, a, x] of steps) {
          if (kind === 1) {
            const more = rows[x].length
            rows[a] = inOrder([...rows[a], ...rows[x]]); rows[x] = []
            yield { at: 'join', say: `Merge the lists of box ${a} and box ${x}. ${rows[a].length === 1 ? 'One button is' : `${rows[a].length || 'No'} buttons are`} moved, ${more} of them from box ${x}.`, vars: { answers: [...answers] }, boxes: table(rows, { now: [[a, 0, rows[a].length]] }) }
          } else if (kind === 2) {
            const i = below(rows[a], x)
            rows.push(rows[a].splice(i))
            yield { at: 'cut', say: `In box ${a} the sizes from ${x} on begin at place ${i}. What stands there and behind goes to box ${rows.length - 1}: ${buttons(rows.at(-1).length)}.`, vars: { answers: [...answers] }, boxes: table(rows, { kept: [[a, 0, i]], now: [[rows.length - 1, 0, rows.at(-1).length]] }) }
          } else {
            const i = below(rows[a], x)
            answers.push(i)
            yield { at: 'ask', say: `Which buttons of box ${a} are smaller than ${x}? The binary search ends at place ${i}, so the answer is ${i}.`, vars: { answers: [...answers] }, boxes: table(rows, { good: [[a, 0, i]] }) }
          }
        }
        yield { at: 'done', say: answers.length ? `All steps are done. The answers are ${listed(answers)}.` : 'All steps are done, and nobody has asked anything.', vars: { answers: [...answers] }, boxes: table(rows) }
        return answers
      },
      code: {
        python: `
from bisect import bisect_left


def count_buttons(boxes, steps):
    rows = [sorted(box) for box in boxes]    #@ sort
    answers = []
    for kind, a, x in steps:
        if kind == 1:
            rows[a] = sorted(rows[a] + rows[x])   #@ join
            rows[x] = []                     #@ join
        elif kind == 2:
            i = bisect_left(rows[a], x)      #@ cut
            rows.append(rows[a][i:])         #@ cut
            del rows[a][i:]                  #@ cut
        else:
            answers.append(bisect_left(rows[a], x))   #@ ask
    return answers                           #@ done
`,
        js: `
function countButtons(boxes, steps) {
  const rows = boxes.map((box) => [...box].sort((a, b) => a - b));   //@ sort
  const answers = [];
  for (const [kind, a, x] of steps) {
    if (kind === 1) {
      rows[a] = merge(rows[a], rows[x]);     //@ join
      rows[x] = [];                          //@ join
    } else if (kind === 2) {
      const i = find(rows[a], x);            //@ cut
      rows.push(rows[a].slice(i));           //@ cut
      rows[a].length = i;                    //@ cut
    } else {
      answers.push(find(rows[a], x));        //@ ask
    }
  }
  return answers;                            //@ done
}

function merge(one, two) {
  const all = new Array(one.length + two.length);
  let i = 0, j = 0;
  for (let k = 0; k < all.length; k++) {
    all[k] = j === two.length || one[i] <= two[j] ? one[i++] : two[j++];
  }
  return all;
}

function find(row, x) {
  let low = 0, high = row.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (row[middle] < x) low = middle + 1;
    else high = middle;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] countButtons(int[][] boxes, int[][] steps) {
    List<int[]> rows = new ArrayList<>();
    for (int[] box : boxes) {
      int[] row = box.clone();
      Arrays.sort(row);                      //@ sort
      rows.add(row);
    }
    List<Integer> answers = new ArrayList<>();
    for (int[] step : steps) {
      int a = step[1], x = step[2];
      int[] row = rows.get(a);
      if (step[0] == 1) {
        rows.set(a, merge(row, rows.get(x)));   //@ join
        rows.set(x, new int[0]);             //@ join
      } else if (step[0] == 2) {
        int i = find(row, x);                //@ cut
        rows.add(Arrays.copyOfRange(row, i, row.length));   //@ cut
        rows.set(a, Arrays.copyOf(row, i));   //@ cut
      } else {
        answers.add(find(row, x));           //@ ask
      }
    }
    return answers.stream().mapToInt(Integer::intValue).toArray();   //@ done
  }

  static int[] merge(int[] one, int[] two) {
    int[] all = new int[one.length + two.length];
    int i = 0, j = 0;
    for (int k = 0; k < all.length; k++) {
      boolean first = j == two.length || (i < one.length && one[i] <= two[j]);
      all[k] = first ? one[i++] : two[j++];
    }
    return all;
  }

  static int find(int[] row, int x) {
    int low = 0, high = row.length;
    while (low < high) {
      int middle = (low + high) / 2;
      if (row[middle] < x) low = middle + 1;
      else high = middle;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <vector>
using namespace std;

vector<int> countButtons(const vector<vector<int>>& boxes,
                         const vector<vector<int>>& steps) {
  vector<vector<int>> rows = boxes;
  for (vector<int>& row : rows) sort(row.begin(), row.end());   //@ sort
  vector<int> answers;
  for (const vector<int>& step : steps) {
    int a = step[1], x = step[2];
    if (step[0] == 1) {
      vector<int> all;
      merge(rows[a].begin(), rows[a].end(), rows[x].begin(), rows[x].end(),   //@ join
            back_inserter(all));             //@ join
      rows[a] = all;                         //@ join
      rows[x].clear();                       //@ join
      continue;
    }
    auto at = lower_bound(rows[a].begin(), rows[a].end(), x);
    if (step[0] == 2) {
      vector<int> large(at, rows[a].end());   //@ cut
      rows[a].erase(at, rows[a].end());      //@ cut
      rows.push_back(large);                 //@ cut
    } else {
      answers.push_back(at - rows[a].begin());   //@ ask
    }
  }
  return answers;                            //@ done
}
`,
      },
    },
    {
      id: 'lay-tree-on-tree',
      name: 'Lay the trees on each other, and cut them again',
      time: 'O((n + q) log n)', space: 'O((n + q) log n)', growth: false,
      cost: 'A tree has 17 levels at most. So n buttons make at most 17 nodes each at the beginning, and each of q steps makes 17 more if it is a cut. Every node can be used up by a join only once. That is less than 2.6 million moves for all joins together.',
      idea: [
        'Sort all sizes once and give each a place. Over the places lies a tree that halves the range again and again. Every box has a tree of its own with only the nodes it needs, and each node counts the buttons below it.',
        'To pour one box into another, lay one tree on the other. Where both have a node, add the counts and go on with both halves. Where only one has a branch, hand it over as it is. That is the place where nothing overlaps.',
        'To cut at a size, walk down to its place. At each node the walk makes a second one for the new box. If it goes to the left, the whole right half moves over. If it goes to the right, the left half stays. On the way back both counts are set anew.',
        'A question walks down in the same way and adds up the left halves it passes.',
      ],
      right: 'All trees halve the range at the same spots, so nodes that lie on each other stand for the same sizes, and their counts may be added. A cut touches only the nodes on one way, for all others lie fully on one side of it. Now the cost: a join goes one step further only where two nodes meet, and then one of the two is gone for good. So the joins cannot take more steps than nodes were ever made, no matter how unequal the boxes are and how often they are cut.',
      use: 'When sets of numbers from a known range are joined and parted in any order and the questions are about ranks. Sums, smallest and largest values work in the same way.',
      views: { boxes: { type: 'grid', label: 'one line for each box', look: 'table' }, tree: { type: 'tree', label: 'the tree at hand, leaves with their size' } },
      *steps({ boxes, steps }) {
        const t = forest(boxes), rows = boxes.map(inOrder), answers = [], tops = []
        const vars = () => ({ nodes: t.count.length - 1, answers: [...answers] })
        yield { at: 'begin', say: `There ${t.sizes.length === 1 ? 'is one size' : `are ${t.sizes.length} different sizes`}: ${listed(t.sizes)}. Their places count from 0 on.`, vars: vars(), boxes: table(rows), tree: t.draw(0, 0, () => '') }
        for (const [i, box] of boxes.entries()) {
          tops.push(t.grow(box))
          yield { at: box.length ? ['grow', 'put'] : 'grow', say: box.length ? `Box ${i} gets its tree. The top counts ${buttons(box.length)}, and each leaf stands for a size.` : `Box ${i} is empty, so its tree is a single node with 0.`, vars: vars(), boxes: table(rows, { now: [[i, 0, box.length]] }), tree: t.draw(tops[i], 0, () => 'now') }
        }
        for (const [kind, a, x] of steps) {
          t.ran.clear()
          if (kind === 1) {
            const tree = t.draw(tops[a], tops[x], (one, two) => (one && two ? 'pair' : one ? 'kept' : 'now')), both = tree.tone.pair?.length ?? 0
            const whole = tree.kids.filter((_, i) => tree.tone.pair?.includes(i)).flat().filter((k) => k !== null && tree.tone.now?.includes(k)).length, free = !tops[a]
            tops[a] = t.lay(tops[a], tops[x]); tops[x] = 0
            rows[a] = inOrder([...rows[a], ...rows[x]]); rows[x] = []
            yield { at: ['join', ...t.ran], say: both ? `Lay the tree of box ${x} on that of box ${a}. ${both === 1 ? 'One node is' : `${both} nodes are`} in both and ${both === 1 ? 'melts' : 'melt'} into one. ${whole ? `${whole === 1 ? 'One branch comes' : `${whole} branches come`} over whole.` : 'No branch is left over.'}` : free ? `Box ${a} has no tree, so it takes over the one of box ${x} as it is.` : `Box ${x} has no tree, so nothing changes in box ${a}.`, vars: vars(), boxes: table(rows, { now: [[a, 0, rows[a].length]] }), tree }
          } else if (kind === 2) {
            const p = t.placeOf(x), tree = t.draw(tops[a], 0, (one, two, from, to) => (from >= p ? 'now' : to <= p ? 'kept' : 'pair')), before = t.count.length
            tops.push(t.cut(tops[a], t.half, p))
            rows.push(rows[a].splice(below(rows[a], x)))
            const made = t.count.length - before
            yield { at: ['cut', ...t.ran], say: `Cut box ${a} at size ${x}, which is place ${p}. ${made ? `The walk down makes ${made === 1 ? 'one new node' : `${made} new nodes`}.` : 'It has no tree, so there is nothing to walk.'} Box ${rows.length - 1} gets ${buttons(rows.at(-1).length)}.`, vars: vars(), boxes: table(rows, { kept: [[a, 0, rows[a].length]], now: [[rows.length - 1, 0, rows.at(-1).length]] }), tree }
          } else {
            const p = t.placeOf(x), way = new Set(), taken = new Set(), parts = []
            for (let node = tops[a], part = t.half; node; part >>= 1) {
              way.add(node)
              if (!part) break
              if (p & part) { t.ran.add('add'); if (t.left[node]) { taken.add(t.left[node]); parts.push(t.count[t.left[node]]) } node = t.right[node] } else { t.ran.add('go'); node = t.left[node] }
            }
            const found = parts.reduce((sum, k) => sum + k, 0)
            answers.push(found)
            yield { at: ['ask', ...t.ran], say: `How many in box ${a} are smaller than ${x}? Walk to place ${p}. ${parts.length ? `The left halves on the way hold ${parts.length === 1 ? parts[0] : `${parts.join(' + ')} = ${found}`}.` : 'There is no left half to add, so the answer is 0.'}`, vars: vars(), boxes: table(rows, { good: [[a, 0, found]] }), tree: t.draw(tops[a], 0, (one) => (taken.has(one) ? 'good' : way.has(one) ? 'now' : '')) }
          }
        }
        yield { at: 'done', say: answers.length ? `The steps are done, and ${listed(answers)} ${answers.length === 1 ? 'is the answer' : 'are the answers'}. In all ${t.count.length - 1} nodes were made.` : 'The steps are done. There was no question among them.', vars: vars(), boxes: table(rows), tree: t.draw(tops[steps.at(-1)[1]], 0, () => '') }
        return answers
      },
      code: {
        python: `
from bisect import bisect_left


def count_buttons(boxes, steps):
    sizes = sorted({size for box in boxes for size in box})   #@ begin
    half = 1                                 #@ begin
    while half * 2 <= len(sizes):            #@ begin
        half *= 2
    left, right, count = [0], [0], [0]

    def fresh():
        left.append(0)
        right.append(0)
        count.append(0)
        return len(count) - 1

    def grow(box):
        top = fresh()                        #@ grow
        for size in box:
            place, node, part = bisect_left(sizes, size), top, half
            count[node] += 1                 #@ put
            while part:
                side = right if place & part else left   #@ put
                if not side[node]:
                    side[node] = fresh()     #@ put
                node = side[node]            #@ put
                count[node] += 1             #@ put
                part //= 2
        return top

    def lay(a, b):
        if not a or not b:
            return a or b                    #@ over
        count[a] += count[b]                 #@ both
        left[a] = lay(left[a], left[b])      #@ both
        right[a] = lay(right[a], right[b])   #@ both
        return a

    def cut(node, part, place):
        if not node:
            return 0
        other = fresh()
        if not part:
            count[other] = count[node]       #@ leaf
        elif place & part:
            right[other] = cut(right[node], part // 2, place)   #@ down
        else:
            right[other], right[node] = right[node], 0   #@ whole
            left[other] = cut(left[node], part // 2, place)   #@ whole
        if part:
            count[other] = count[left[other]] + count[right[other]]
        count[node] -= count[other]
        return other

    def smaller(node, place):
        found, part = 0, half
        while node and part:
            if place & part:
                found += count[left[node]]   #@ add
                node = right[node]           #@ add
            else:
                node = left[node]            #@ go
            part //= 2
        return found

    tops = [grow(box) for box in boxes]
    answers = []
    for kind, a, x in steps:
        if kind == 1:
            tops[a], tops[x] = lay(tops[a], tops[x]), 0   #@ join
        elif kind == 2:
            tops.append(cut(tops[a], half, bisect_left(sizes, x)))   #@ cut
        else:
            answers.append(smaller(tops[a], bisect_left(sizes, x)))   #@ ask
    return answers                           #@ done
`,
        js: `
function countButtons(boxes, steps) {
  const sizes = [...new Set(boxes.flat())].sort((a, b) => a - b);   //@ begin
  let half = 1, nodes = 1;                   //@ begin
  while (half * 2 <= sizes.length) half *= 2;   //@ begin
  const total = boxes.reduce((sum, box) => sum + box.length, 0);
  const room = 1 + boxes.length + 17 * (total + steps.length);
  const left = new Int32Array(room);
  const right = new Int32Array(room);
  const count = new Int32Array(room);

  function grow(box) {
    const top = nodes++;                     //@ grow
    for (const size of box) {
      const place = find(sizes, size);       //@ put
      let node = top;
      count[node]++;                         //@ put
      for (let part = half; part; part >>= 1) {
        const side = place & part ? right : left;   //@ put
        if (!side[node]) side[node] = nodes++;   //@ put
        node = side[node];                   //@ put
        count[node]++;                       //@ put
      }
    }
    return top;
  }

  function lay(a, b) {
    if (!a || !b) return a || b;             //@ over
    count[a] += count[b];                    //@ both
    left[a] = lay(left[a], left[b]);         //@ both
    right[a] = lay(right[a], right[b]);      //@ both
    return a;
  }

  function cut(node, part, place) {
    if (!node) return 0;
    const other = nodes++;
    if (!part) {
      count[other] = count[node];            //@ leaf
    } else if (place & part) {
      right[other] = cut(right[node], part >> 1, place);   //@ down
    } else {
      right[other] = right[node];            //@ whole
      right[node] = 0;                       //@ whole
      left[other] = cut(left[node], part >> 1, place);   //@ whole
    }
    if (part) count[other] = count[left[other]] + count[right[other]];
    count[node] -= count[other];
    return other;
  }

  function smaller(node, place) {
    let found = 0;
    for (let part = half; node && part; part >>= 1) {
      if (place & part) {
        found += count[left[node]];          //@ add
        node = right[node];                  //@ add
      } else {
        node = left[node];                   //@ go
      }
    }
    return found;
  }

  const tops = boxes.map(grow);
  const answers = [];
  for (const [kind, a, x] of steps) {
    if (kind === 1) {
      tops[a] = lay(tops[a], tops[x]);       //@ join
      tops[x] = 0;                           //@ join
    } else if (kind === 2) {
      tops.push(cut(tops[a], half, find(sizes, x)));   //@ cut
    } else {
      answers.push(smaller(tops[a], find(sizes, x)));   //@ ask
    }
  }
  return answers;                            //@ done
}

function find(row, x) {
  let low = 0, high = row.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (row[middle] < x) low = middle + 1;
    else high = middle;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sizes, left, right, count;
  static int half, nodes;

  static int[] countButtons(int[][] boxes, int[][] steps) {
    sizes = Arrays.stream(boxes).flatMapToInt(Arrays::stream).sorted().distinct().toArray();   //@ begin
    half = nodes = 1;                        //@ begin
    while (half * 2 <= sizes.length) half *= 2;   //@ begin
    int total = Arrays.stream(boxes).mapToInt(box -> box.length).sum();
    int room = 1 + boxes.length + 17 * (total + steps.length);
    left = new int[room];
    right = new int[room];
    count = new int[room];
    int[] tops = new int[boxes.length + steps.length];
    int there = 0;
    for (int[] box : boxes) tops[there++] = grow(box);
    List<Integer> answers = new ArrayList<>();
    for (int[] step : steps) {
      int a = step[1], x = step[2];
      if (step[0] == 1) {
        tops[a] = lay(tops[a], tops[x]);     //@ join
        tops[x] = 0;                         //@ join
      } else if (step[0] == 2) {
        tops[there++] = cut(tops[a], half, find(x));   //@ cut
      } else {
        answers.add(smaller(tops[a], find(x)));   //@ ask
      }
    }
    return answers.stream().mapToInt(Integer::intValue).toArray();   //@ done
  }

  static int grow(int[] box) {
    int top = nodes++;                       //@ grow
    for (int size : box) {
      int place = find(size), node = top;    //@ put
      count[node]++;                         //@ put
      for (int part = half; part > 0; part /= 2) {
        int[] side = (place & part) > 0 ? right : left;   //@ put
        if (side[node] == 0) side[node] = nodes++;   //@ put
        node = side[node];                   //@ put
        count[node]++;                       //@ put
      }
    }
    return top;
  }

  static int lay(int a, int b) {
    if (a == 0 || b == 0) return a + b;      //@ over
    count[a] += count[b];                    //@ both
    left[a] = lay(left[a], left[b]);         //@ both
    right[a] = lay(right[a], right[b]);      //@ both
    return a;
  }

  static int cut(int node, int part, int place) {
    if (node == 0) return 0;
    int other = nodes++;
    if (part == 0) {
      count[other] = count[node];            //@ leaf
    } else if ((place & part) > 0) {
      right[other] = cut(right[node], part / 2, place);   //@ down
    } else {
      right[other] = right[node];            //@ whole
      right[node] = 0;                       //@ whole
      left[other] = cut(left[node], part / 2, place);   //@ whole
    }
    if (part > 0) count[other] = count[left[other]] + count[right[other]];
    count[node] -= count[other];
    return other;
  }

  static int smaller(int node, int place) {
    int found = 0;
    for (int part = half; node > 0 && part > 0; part /= 2) {
      if ((place & part) > 0) {
        found += count[left[node]];          //@ add
        node = right[node];                  //@ add
      } else node = left[node];              //@ go
    }
    return found;
  }

  static int find(int x) {
    int i = Arrays.binarySearch(sizes, x);
    return i < 0 ? -i - 1 : i;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Trees {
  int half = 1;
  vector<int> left = {0}, right = {0}, count = {0};

  int fresh() {
    for (vector<int>* row : {&left, &right, &count}) row->push_back(0);
    return count.size() - 1;
  }

  void put(int node, int place) {
    count[node]++;                           //@ put
    for (int part = half; part; part /= 2) {
      vector<int>& side = place & part ? right : left;   //@ put
      int next = side[node] ? side[node] : fresh();   //@ put
      node = side[node] = next;              //@ put
      count[node]++;                         //@ put
    }
  }

  int lay(int a, int b) {
    if (!a || !b) return a + b;              //@ over
    count[a] += count[b];                    //@ both
    left[a] = lay(left[a], left[b]);         //@ both
    right[a] = lay(right[a], right[b]);      //@ both
    return a;
  }

  int cut(int node, int part, int place) {
    if (!node) return 0;
    int other = fresh();
    if (!part) {
      count[other] = count[node];            //@ leaf
    } else if (place & part) {
      int rest = cut(right[node], part / 2, place);   //@ down
      right[other] = rest;                   //@ down
    } else {
      right[other] = right[node];            //@ whole
      right[node] = 0;                       //@ whole
      int rest = cut(left[node], part / 2, place);   //@ whole
      left[other] = rest;                    //@ whole
    }
    if (part) count[other] = count[left[other]] + count[right[other]];
    count[node] -= count[other];
    return other;
  }

  int smaller(int node, int place) {
    int found = 0;
    for (int part = half; node && part; part /= 2) {
      if (place & part) {
        found += count[left[node]];          //@ add
        node = right[node];                  //@ add
      } else node = left[node];              //@ go
    }
    return found;
  }
};

vector<int> countButtons(const vector<vector<int>>& boxes,
                         const vector<vector<int>>& steps) {
  vector<int> sizes, tops, answers;
  for (const vector<int>& box : boxes) sizes.insert(sizes.end(), box.begin(), box.end());
  sort(sizes.begin(), sizes.end());          //@ begin
  sizes.erase(unique(sizes.begin(), sizes.end()), sizes.end());   //@ begin
  auto find = [&](int x) {
    return (int) (lower_bound(sizes.begin(), sizes.end(), x) - sizes.begin());
  };
  Trees trees;
  while (trees.half * 2 <= (int) sizes.size()) trees.half *= 2;   //@ begin
  for (const vector<int>& box : boxes) {
    tops.push_back(trees.fresh());           //@ grow
    for (int size : box) trees.put(tops.back(), find(size));
  }
  for (const vector<int>& step : steps) {
    int a = step[1], x = step[2];
    if (step[0] == 1) {
      tops[a] = trees.lay(tops[a], tops[x]);   //@ join
      tops[x] = 0;                           //@ join
    } else if (step[0] == 2) {
      tops.push_back(trees.cut(tops[a], trees.half, find(x)));   //@ cut
    } else {
      answers.push_back(trees.smaller(tops[a], find(x)));   //@ ask
    }
  }
  return answers;                            //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts equal sizes only once',
      js: `
function countButtons(boxes, steps) {
  const rows = boxes.map((box) => [...box].sort((a, b) => a - b)), answers = [];
  const find = (row, x) => { let low = 0, high = row.length; while (low < high) { const middle = (low + high) >> 1; if (row[middle] < x) low = middle + 1; else high = middle; } return low; };
  for (const [kind, a, x] of steps) {
    if (kind === 1) { rows[a] = [...new Set([...rows[a], ...rows[x]])].sort((a, b) => a - b); rows[x] = []; }
    else if (kind === 2) rows.push(rows[a].splice(find(rows[a], x)));
    else answers.push(find(rows[a], x));
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves the size itself in the old box',
      js: `
function countButtons(boxes, steps) {
  const rows = boxes.map((box) => [...box].sort((a, b) => a - b)), answers = [];
  const find = (row, x) => { let low = 0, high = row.length; while (low < high) { const middle = (low + high) >> 1; if (row[middle] < x) low = middle + 1; else high = middle; } return low; };
  for (const [kind, a, x] of steps) {
    if (kind === 1) { rows[a] = [...rows[a], ...rows[x]].sort((a, b) => a - b); rows[x] = []; }
    else if (kind === 2) rows.push(rows[a].splice(find(rows[a], x + 1)));
    else answers.push(find(rows[a], x));
  }
  return answers;
}
`,
    },
    {
      name: 'Counts the size itself as smaller',
      js: `
function countButtons(boxes, steps) {
  const rows = boxes.map((box) => [...box].sort((a, b) => a - b)), answers = [];
  const find = (row, x) => { let low = 0, high = row.length; while (low < high) { const middle = (low + high) >> 1; if (row[middle] < x) low = middle + 1; else high = middle; } return low; };
  for (const [kind, a, x] of steps) {
    if (kind === 1) { rows[a] = [...rows[a], ...rows[x]].sort((a, b) => a - b); rows[x] = []; }
    else if (kind === 2) rows.push(rows[a].splice(find(rows[a], x)));
    else answers.push(find(rows[a], x + 1));
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves the poured box full',
      js: `
function countButtons(boxes, steps) {
  const rows = boxes.map((box) => [...box].sort((a, b) => a - b)), answers = [];
  const find = (row, x) => { let low = 0, high = row.length; while (low < high) { const middle = (low + high) >> 1; if (row[middle] < x) low = middle + 1; else high = middle; } return low; };
  for (const [kind, a, x] of steps) {
    if (kind === 1) rows[a] = [...rows[a], ...rows[x]].sort((a, b) => a - b).slice(0, 200000);
    else if (kind === 2) rows.push(rows[a].splice(find(rows[a], x)));
    else answers.push(find(rows[a], x));
  }
  return answers;
}
`,
    },
    {
      name: 'Gives no number to an empty new box',
      js: `
function countButtons(boxes, steps) {
  const rows = boxes.map((box) => [...box].sort((a, b) => a - b)), answers = [];
  const find = (row, x) => { let low = 0, high = row.length; while (low < high) { const middle = (low + high) >> 1; if (row[middle] < x) low = middle + 1; else high = middle; } return low; };
  for (const [kind, a, x] of steps) {
    rows[a] ??= [];
    if (kind === 1) { rows[a] = [...rows[a], ...(rows[x] ?? [])].sort((a, b) => a - b); rows[x] = []; }
    else if (kind === 2) { const large = rows[a].splice(find(rows[a], x)); if (large.length) rows.push(large); }
    else answers.push(find(rows[a], x));
  }
  return answers;
}
`,
    },
    {
      name: 'Puts one list behind the other',
      js: `
function countButtons(boxes, steps) {
  const rows = boxes.map((box) => [...box].sort((a, b) => a - b)), answers = [];
  const find = (row, x) => { let low = 0, high = row.length; while (low < high) { const middle = (low + high) >> 1; if (row[middle] < x) low = middle + 1; else high = middle; } return low; };
  for (const [kind, a, x] of steps) {
    if (kind === 1) { rows[a] = [...rows[a], ...rows[x]]; rows[x] = []; }
    else if (kind === 2) rows.push(rows[a].splice(find(rows[a], x)));
    else answers.push(find(rows[a], x));
  }
  return answers;
}
`,
    },
    {
      name: 'Keeps the old counts after a cut',
      js: `
function countButtons(boxes, steps) {
  const sizes = [...new Set(boxes.flat())].sort((a, b) => a - b), answers = [];
  const find = (x) => { let low = 0, high = sizes.length; while (low < high) { const middle = (low + high) >> 1; if (sizes[middle] < x) low = middle + 1; else high = middle; } return low; };
  let half = 1;
  while (half * 2 <= sizes.length) half *= 2;
  const put = (node, place) => { node.count++; for (let part = half; part; part >>= 1) { const side = place & part ? 'right' : 'left'; node = node[side] ??= { count: 0 }; node.count++; } };
  const lay = (a, b) => { if (!a || !b) return a || b; a.count += b.count; a.left = lay(a.left, b.left); a.right = lay(a.right, b.right); return a; };
  const cut = (node, part, place) => {
    if (!node) return undefined;
    const other = { count: node.count };
    if (!part) return other;
    if (place & part) other.right = cut(node.right, part >> 1, place);
    else { other.right = node.right; node.right = undefined; other.left = cut(node.left, part >> 1, place); }
    other.count = (other.left?.count ?? 0) + (other.right?.count ?? 0);
    return other;
  };
  const tops = boxes.map((box) => { const top = { count: 0 }; for (const size of box) put(top, find(size)); return top; });
  for (const [kind, a, x] of steps) {
    if (kind === 1) { tops[a] = lay(tops[a], tops[x]); tops[x] = undefined; continue; }
    const place = find(x);
    if (kind === 2) { tops.push(cut(tops[a], half, place)); continue; }
    let node = tops[a], found = 0;
    for (let part = half; node && part; part >>= 1) { if (place & part) { found += node.left?.count ?? 0; node = node.right; } else node = node.left; }
    answers.push(found);
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining without a look at the order', text: 'If all sizes of one box lie below those of the other, one list can go behind the other. Boxes that overlap need more, because each button has to get between its neighbours.', wrong: 'Puts one list behind the other', shows: { boxes: [[3, 8], [5, 6]], steps: [[1, 0, 1], [3, 0, 6]] } },
    { title: 'Forgetting to empty the poured box', text: 'Afterwards two boxes hold the same buttons. In the version with trees it is even worse: both share branches, and the next step with one of them changes the other one too.', wrong: 'Leaves the poured box full', shows: { boxes: [[14], [22]], steps: [[1, 0, 1], [3, 1, 30]] } },
    { title: 'Losing buttons of the same size', text: 'A set knows each number once, but a box may hold many buttons of one size. At a leaf the two counts have to be added like everywhere else.', wrong: 'Counts equal sizes only once', shows: { boxes: [[16, 20], [16]], steps: [[1, 0, 1], [3, 0, 20]] } },
    { title: 'Cutting and leaving the counts alone', text: 'A cut moves branches away, so every node on the way holds fewer buttons than before. Its count has to go down by what the new node got.', wrong: 'Keeps the old counts after a cut', shows: { boxes: [[11, 17, 23]], steps: [[2, 0, 17], [3, 0, 24]] } },
  ],
  questions: [
    { q: 'Why not pour the smaller box into the larger one, button by button?', a: 'Without cuts that is good: whenever a button moves, its box gets at least twice as large, so it moves 16 times at most. A cut in the middle takes this away again. Cut and join in turns, and 25,000 buttons move in every round.' },
    { q: 'How much memory do the nodes need?', a: 'At most 17 for each button and for each cut, which is 2.55 million here, with three numbers each. Nodes that a join has used up could go to a list of free ones and be taken again. Then there are never more of them than the boxes need at that moment.' },
    { q: 'Can a balanced search tree do this as well?', a: 'Yes. A tree with priorities by chance can be cut at a size in O(log n). To join two that overlap, cut one at the root of the other and go on with both halves. That is a factor of log n slower in the worst case, but the sizes need not be known in advance.' },
    { q: 'What if the sizes are not known at the beginning?', a: 'Take the whole range from 1 to 200,000 as places. That makes the trees only two levels higher. Or, if all steps are there from the start, read them once and collect the sizes first.' },
  ],
  related: ['k-th-largest-in-a-group-while-groups-join', 'rings-that-split-and-join', 'delete-from-a-balanced-tree', 'search-tree-with-all-its-versions'],
}
