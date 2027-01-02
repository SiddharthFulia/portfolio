const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const times = (k) => (k === 1 ? 'one reading' : `${k} readings`)
const root = (n) => { let b = 1; while ((b + 1) * (b + 1) <= n) b++; return b }
// The blocks as [first, last] places
const blocksOf = (n, size) => range(0, Math.ceil(n / size)).map((b) => [b * size, Math.min(n, (b + 1) * size) - 1])
// The answers so far, a line for each question
function table(lines, tone) {
  const cells = (k) => [[k, 2], [k, 3]]
  return { rows: lines.length ? lines.map((l) => [...l]) : [[null, null, null, null]], top: ['first', 'last', 'weight', 'read'], tone: tone === 'now' ? { now: cells(lines.length - 1) } : tone === 'all' ? { good: lines.flatMap((_, k) => cells(k)) } : {} }
}
// The crates with a line for each block, and its label in the last column. `single` are crates, `whole` are blocks
function crates(weights, { single = [], whole = [], labels = true, fresh = false } = {}) {
  const size = root(weights.length), blocks = blocksOf(weights.length, size)
  return {
    rows: blocks.map(([a, b]) => [...range(a, a + size).map((i) => (i <= b ? weights[i] : null)), ...(labels ? [sum(weights.slice(a, b + 1))] : [])]),
    top: [...range(0, size).map((i) => `+${i}`), ...(labels ? ['label'] : [])], left: blocks.map(([a]) => String(a)),
    tone: { now: [...single.map((i) => [Math.floor(i / size), i % size]), ...(fresh ? blocks.map((_, b) => [b, size]) : [])], pair: whole.map((b) => [b, size]), gone: whole.flatMap((b) => range(0, blocks[b][1] - blocks[b][0] + 1).map((i) => [b, i])) },
  }
}
// What is read for one question: whole blocks and single places
function readingsOf(weights, [first, last]) {
  const blocks = blocksOf(weights.length, root(weights.length))
  const whole = range(0, blocks.length).filter((b) => first <= blocks[b][0] && blocks[b][1] <= last)
  const single = range(first, last + 1).filter((i) => !whole.some((b) => blocks[b][0] <= i && i <= blocks[b][1]))
  return { whole, single, total: sum(weights.slice(first, last + 1)), count: whole.length + single.length }
}

// The best way once more, with one slip in it: what people hand in who know the idea and miss a detail
const slip = ({ size = 'Math.floor(Math.sqrt(n))', end = 'Math.min(n, i + size) - 1', one = '', step = 'i += size' }) => `
function weigh(weights, questions) {
  const n = weights.length, size = ${size}, labels = new Array(Math.ceil(n / size)).fill(0);
  weights.forEach((w, i) => { labels[Math.floor(i / size)] += w; });
  return questions.map(([first, last]) => {
    let total = 0, readings = 0, i = first;
    ${one}
    while (i <= last) {
      if (i % size === 0 && ${end} <= last) {
        total += labels[i / size];
        ${step};
      } else {
        total += weights[i];
        i++;
      }
      readings++;
    }
    return [total, readings];
  });
}
`

export default {
  rank: 29006,
  title: 'Sums of blocks of equal size',
  known: ['sqrt decomposition'],
  also: ['square root decomposition', 'block sums', 'bucket sums', 'range sum with blocks'],
  level: 'easy',
  sections: ['range-queries', 'arrays'],
  parts: { 'offline-methods': 'square-root' },
  tags: ['square root blocks', 'counting'],
  topics: ['arrays'],
  about: 'Crates stand in a row, and every few of them share a label with their weight. Weigh any stretch and count how little you have to read.',

  task: [
    'Crates stand in a long row, and `weights[i]` is written on crate `i`. They are bundled into blocks of equal size from the left: a block has as many crates as the square root of their number, rounded down. The last block may be shorter. Each block has a label with the weight of all its crates.',
    'A worker wants to know what the crates from `first` to `last` weigh, both included. For every block that lies completely in this stretch he reads only the label. All other crates of the stretch he reads one by one.',
    'Return for each question `[first, last]` the weight of the stretch and the number of things he reads, as `[weight, readings]`.',
  ],
  call: {
    name: 'weigh',
    takes: {
      weights: { type: 'int[]', label: 'Weights of the crates', min: 1, max: 10000, least: 1, upTo: 100000, most: 11 },
      questions: { type: 'int[][]', label: 'Questions: first, last', min: 0, max: 99999, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[][]',
    valid({ weights, questions }) {
      if (questions.some((q) => q.length !== 2)) return 'Questions: each one has two places, such as [2, 7].'
      if (questions.some(([first, last]) => first > last)) return 'Questions: the first place cannot lie behind the last one.'
      if (questions.some(([, last]) => last >= weights.length)) return `Questions: the last crate has the number ${weights.length - 1}.`
    },
  },
  examples: [
    { in: { weights: [5, 2, 8, 1, 4, 7, 3, 6, 9, 2, 5], questions: [[1, 8], [4, 5], [6, 10]] }, out: [[40, 4], [11, 2], [25, 2]], why: 'The root of 11 is 3.3, so a block has 3 crates and the last one only 2. From 1 to 8 he reads crates 1 and 2 and the labels of blocks 1 and 2. From 4 to 5 there is no whole block. From 6 to 10 two labels are enough.' },
    { in: { weights: [3, 9], questions: [[0, 1]] }, out: [[12, 2]], why: 'The root of 2 is rounded down to 1, so each crate is a block of its own.' },
  ],
  limits: [
    { is: '1 to 100,000 crates', so: 'A block has up to 316 crates, and there are up to 317 blocks.' },
    { is: '1 to 50,000 questions', so: 'Reading every crate of every stretch can take 5 billion steps.' },
    { is: 'A crate weighs 1 to 10,000', so: 'All together weigh a billion at most, which fits into 32 bits.' },
  ],
  hints: [
    'With whole numbers, `i / size` rounded down is the block of crate i. So how do you get all labels in a single walk?',
    'Walk from `first` to `last`. If you stand at the beginning of a block and its last crate is in the stretch too, you can jump over it. What do you do otherwise?',
    'Where does the last block end if it is shorter than the others?',
  ],
  asks: {
    views: { weights: { type: 'grid', look: 'table', label: 'crates, a line for each block' }, answers: { type: 'grid', look: 'table', label: 'questions and answers' } },
    *steps({ weights, questions }) {
      const n = weights.length, size = root(n), blocks = blocksOf(n, size), lines = []
      yield { say: `${n} crates, and the root of ${n} rounded down is ${size}. So there are ${blocks.length} ${blocks.length === 1 ? 'block' : 'blocks'}, the last one with ${blocks.at(-1)[1] - blocks.at(-1)[0] + 1}.`, weights: crates(weights), answers: table([]) }
      for (const [first, last] of questions) {
        const { whole, single, total, count } = readingsOf(weights, [first, last])
        lines.push([first, last, total, count])
        yield { say: `From ${first} to ${last}: ${whole.length ? `${whole.length} ${whole.length === 1 ? 'label' : 'labels'}` : 'no label'} and ${single.length ? `${single.length} ${single.length === 1 ? 'crate' : 'crates'}` : 'no single crate'}. That is ${times(count)}, and ${total} in all.`, weights: crates(weights, { single, whole }), answers: table(lines, 'now') }
      }
    },
  },
  hidden: [
    { name: 'A single crate', in: { weights: [7], questions: [[0, 0]] }, breaks: 'Dividing by a block size of 0. The root of 1 is 1, and the only crate is a whole block.' },
    { name: 'Inside one block', in: { weights: [1, 2, 3, 4, 5, 6, 7, 8, 9], questions: [[4, 4], [3, 4], [7, 8]] }, breaks: 'Walking to the end of the first block without asking whether the stretch ends before it.', catches: ['Reads the first block to its end'] },
    { name: 'A short block at the end', in: { weights: [4, 4, 4, 4, 1, 1, 1], questions: [[4, 6], [6, 6], [0, 6]] }, breaks: 'Reading behind the end of the row. The blocks have 2 crates here, but the last one has only crate 6.' },
    { name: 'Two crates in the last block', in: { weights: [2, 2, 2, 9, 9, 9, 5, 5, 5, 1, 1], questions: [[9, 10], [0, 10]] }, breaks: 'Asking whether a block has its full length. The last one has 2 of 3 crates, and its label is enough.', catches: ['Misses a last block that is shorter'] },
    { name: 'A root that is not whole', in: { weights: [1, 1, 1, 1, 1, 1, 1, 1], questions: [[0, 7], [1, 6]] }, breaks: 'Rounding the root up. The root of 8 is 2.8, so a block has 2 crates and not 3.', catches: ['Rounds the root up'] },
    { name: 'From the middle to the middle', in: { weights: [3, 1, 4, 1, 5, 9, 2, 6, 5], questions: [[2, 6], [1, 7]] }, breaks: 'Reading the label of a block that only begins in the stretch. Both ends lie inside blocks here.', catches: ['Takes blocks that stick out'] },
    { name: 'Largest size, nearly everything', size: 100000, make: (r, n) => ({ weights: Array(n).fill(10000), questions: r.list(Math.max(1, n >> 1), () => { const edge = Math.min(300, n >> 2); return [r.int(0, edge), n - 1 - r.int(0, edge)] }) }), breaks: 'Reading every crate of the stretch. Each of the 50,000 questions covers nearly all 100,000 crates.', catches: ['crate-by-crate: python, js', 'Misses a last block that is shorter'], near: ['crate-by-crate: java, cpp'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Rounding the root up. The root of 100,000 is 316.2, and with 317 crates in a block nearly every number of readings is different.', catches: ['crate-by-crate: python', 'Rounds the root up', 'Takes blocks that stick out'], near: ['crate-by-crate: js, java, cpp'] },
  ],
  random(r, size) {
    const n = size ?? r.int(1, 11)
    return { weights: r.ints(n, 1, size ? 10000 : 9), questions: r.list(size ? size >> 1 : r.int(1, 4), () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return [Math.min(a, b), Math.max(a, b)] }) }
  },
  worst: (n) => ({ weights: range(0, n).map((i) => 1 + (i % 10000)), questions: range(0, Math.max(1, n >> 1)).map(() => [n > 2 ? 1 : 0, Math.max(0, n - 2)]) }),

  approaches: [
    {
      id: 'crate-by-crate',
      name: 'Read every crate of the stretch',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'Each of the q questions walks over up to n crates. With 100,000 crates and 50,000 questions that is 5 billion steps.',
      idea: [
        'Add up all weights from first to last. That gives the weight without any label.',
        'The number of readings needs no walk at all. Round first up to the next beginning of a block, and last down to the next end of one. The blocks between them are whole, and what remains at both edges is read crate by crate.',
      ],
      right: 'The sum holds every crate of the stretch once. A block is whole exactly if it begins at first or later and ends at last or earlier, so the whole ones lie side by side between the two rounded places. The short block at the end counts as whole if the stretch reaches the last crate.',
      use: 'For a handful of questions. Nothing has to be prepared.',
      views: { weights: { type: 'grid', look: 'table', label: 'crates, a line for each block' }, answers: { type: 'grid', look: 'table', label: 'questions and answers' } },
      *steps({ weights, questions }) {
        const n = weights.length, size = root(n), lines = [], answers = []
        yield { at: 'begin', say: `A block has ${size} ${size === 1 ? 'crate' : 'crates'}, because the root of ${n} is ${Math.round(Math.sqrt(n) * 10) / 10}.`, vars: { size }, weights: crates(weights, { labels: false }), answers: table([]) }
        for (const [first, last] of questions) {
          const { total, count, whole } = readingsOf(weights, [first, last])
          answers.push([total, count])
          lines.push([first, last, total, count])
          yield { at: ['add', 'count', 'note'], say: `Add up ${last - first + 1 === 1 ? 'one crate' : `${last - first + 1} crates`}: ${total}. ${whole.length ? `Blocks ${whole[0]} to ${whole.at(-1)} are whole, so it takes ${times(count)}.`.replace(/Blocks (\d+) to \1 are/, 'Block $1 is') : `No block is whole, so it takes ${times(count)}.`}`, vars: { first, last, total }, weights: crates(weights, { single: range(first, last + 1), labels: false }), answers: table(lines, 'now') }
        }
        yield { at: 'end', say: 'All questions are answered.', vars: {}, weights: crates(weights, { labels: false }), answers: table(lines, 'all') }
        return answers
      },
      code: {
        python: `
from math import isqrt

def weigh(weights, questions):
    n, answers = len(weights), []                     #@ begin
    size = isqrt(n)                                   #@ begin
    for first, last in questions:
        total = sum(weights[first:last + 1])          #@ add
        begin = (first + size - 1) // size            #@ count
        end = (n + size - 1) // size if last == n - 1 else (last + 1) // size  #@ count
        readings = last - first + 1                   #@ count
        if begin < end:                               #@ count
            crates = min(n, end * size) - begin * size  #@ count
            readings += end - begin - crates          #@ count
        answers.append([total, readings])             #@ note
    return answers                                    #@ end
`,
        js: `
function weigh(weights, questions) {
  const n = weights.length, size = Math.floor(Math.sqrt(n));  //@ begin
  return questions.map(([first, last]) => {           //@ end
    let total = 0, readings = last - first + 1;
    for (let i = first; i <= last; i++) total += weights[i];  //@ add
    const begin = Math.ceil(first / size);            //@ count
    const end = last === n - 1 ? Math.ceil(n / size) : Math.floor((last + 1) / size);  //@ count
    if (begin < end) readings += end - begin - (Math.min(n, end * size) - begin * size);  //@ count
    return [total, readings];                         //@ note
  });
}
`,
        java: `
class Solution {
  static int[][] weigh(int[] weights, int[][] questions) {
    int n = weights.length, size = (int) Math.sqrt(n);  //@ begin
    int[][] answers = new int[questions.length][];    //@ begin
    for (int q = 0; q < questions.length; q++) {
      int first = questions[q][0], last = questions[q][1], total = 0;
      for (int i = first; i <= last; i++) total += weights[i];  //@ add
      int begin = (first + size - 1) / size;          //@ count
      int end = last == n - 1 ? (n + size - 1) / size : (last + 1) / size;  //@ count
      int readings = last - first + 1;                //@ count
      if (begin < end) readings += end - begin - (Math.min(n, end * size) - begin * size);  //@ count
      answers[q] = new int[] {total, readings};       //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<vector<int>> weigh(const vector<int>& weights,
                          const vector<vector<int>>& questions) {
  const int n = weights.size(), size = sqrt(n);       //@ begin
  vector<vector<int>> answers;                        //@ begin
  for (const auto& q : questions) {
    int first = q[0], last = q[1], total = 0;
    for (int i = first; i <= last; i++) total += weights[i];  //@ add
    int begin = (first + size - 1) / size;            //@ count
    int end = last == n - 1 ? (n + size - 1) / size : (last + 1) / size;  //@ count
    int readings = last - first + 1;                  //@ count
    if (begin < end) readings += end - begin - (min(n, end * size) - begin * size);  //@ count
    answers.push_back({total, readings});             //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'labels-and-edges',
      name: 'Whole blocks by their label, the edges one by one',
      time: 'O(n + q · √n)', space: 'O(√n)', growth: false,
      cost: 'One walk over the n crates writes all labels. A question then reads at most √n labels and less than two blocks of single crates, together below 1,000 steps for 100,000 crates.',
      idea: [
        'First write the labels: crate i belongs to block i / size, rounded down. Add its weight there.',
        'A question has three parts. First read single crates until a block begins. Then jump from block to block and read only labels, as long as the last crate of the block lies in the stretch.',
        'What is left at the end is a block that sticks out. Read its crates one by one up to last. Count each crate and each label as one reading. Any of the three parts can be empty.',
      ],
      right: 'The walk never leaves out a crate and never takes one twice, because a label stands for exactly the crates it jumps over. It takes a label whenever a block lies completely in the stretch: those blocks stand side by side, and the walk reaches the first of them at its beginning.',
      use: 'As the first tool for ranges that also change: a new weight touches one crate and one label. If nothing ever changes, running totals answer each question in one step.',
      views: { weights: { type: 'grid', look: 'table', label: 'crates, a line for each block' }, answers: { type: 'grid', look: 'table', label: 'questions and answers' } },
      *steps({ weights, questions }) {
        const n = weights.length, size = root(n), blocks = blocksOf(n, size), labels = blocks.map(([a, b]) => sum(weights.slice(a, b + 1))), lines = [], answers = []
        yield { at: 'begin', say: `Write a label for every ${size === 1 ? 'crate' : `${size} crates`}: ${labels.length} in all.`, vars: { size }, weights: crates(weights, { fresh: true }), answers: table([]) }
        for (const [first, last] of questions) {
          const single = [], whole = []
          let i = first, total = 0, readings = 0
          const show = () => ({ weights: crates(weights, { single, whole }), answers: table(lines) })
          const alone = (from) => (i - from === 1 ? `Crate ${from} is` : `Crates ${from} to ${i - 1} are`)
          while (i <= last && i % size) { total += weights[i]; single.push(i++); readings++ }
          if (i > first) yield { at: 'front', say: `From ${first} to ${last}. ${alone(first)} read one by one${i <= last ? ', up to the next block' : ', and no block begins in this stretch'}. The sum is ${total}.`.replace(/is read one by one/, 'is read by itself'), vars: { total, readings }, ...show() }
          while (i <= last && Math.min(n, i + size) - 1 <= last) { total += labels[i / size]; whole.push(i / size); i += size; readings++ }
          if (whole.length) yield { at: 'label', say: `From ${first} to ${last}. ${whole.length === 1 ? `The block that begins at ${blocks[whole[0]][0]} is whole` : `The blocks that begin at ${blocks[whole[0]][0]}${whole.length > 2 ? ' to ' : ' and '}${blocks[whole.at(-1)][0]} are whole`}, so read ${whole.length === 1 ? 'its label' : 'their labels'}. The sum is ${total}.`, vars: { total, readings }, ...show() }
          const from = i
          while (i <= last) { total += weights[i]; single.push(i++); readings++ }
          if (i > from && from <= last) yield { at: 'back', say: `From ${first} to ${last}. ${alone(from)} read one by one, since the last block sticks out. The sum is ${total}.`.replace(/is read one by one/, 'is read by itself'), vars: { total, readings }, ...show() }
          answers.push([total, readings])
          lines.push([first, last, total, readings])
        }
        yield { at: 'end', say: 'All questions are answered.', vars: {}, weights: crates(weights), answers: table(lines, 'all') }
        return answers
      },
      code: {
        python: `
from math import isqrt

def weigh(weights, questions):
    n, answers = len(weights), []                     #@ begin
    size = isqrt(n)                                   #@ begin
    labels = [sum(weights[i:i + size]) for i in range(0, n, size)]  #@ begin
    for first, last in questions:
        b = (first + size - 1) // size
        e = max(b, len(labels) if last == n - 1 else (last + 1) // size)
        front = weights[first:min(b * size, last + 1)]  #@ front
        total, readings = sum(front), len(front)      #@ front
        total += sum(labels[b:e])                     #@ label
        readings += e - b                             #@ label
        back = weights[e * size:last + 1]             #@ back
        total += sum(back)                            #@ back
        readings += len(back)                         #@ back
        answers.append([total, readings])
    return answers                                    #@ end
`,
        js: `
function weigh(weights, questions) {
  const n = weights.length, size = Math.floor(Math.sqrt(n));  //@ begin
  const labels = new Array(Math.ceil(n / size)).fill(0);  //@ begin
  weights.forEach((w, i) => { labels[Math.floor(i / size)] += w; });  //@ begin
  return questions.map(([first, last]) => {           //@ end
    let total = 0, readings = 0, i = first;
    for (; i <= last && i % size !== 0; i++) {        //@ front
      total += weights[i];                            //@ front
      readings++;                                     //@ front
    }
    for (; i <= last && Math.min(n, i + size) - 1 <= last; i += size) {
      total += labels[i / size];                      //@ label
      readings++;                                     //@ label
    }
    for (; i <= last; i++) {                          //@ back
      total += weights[i];                            //@ back
      readings++;                                     //@ back
    }
    return [total, readings];
  });
}
`,
        java: `
class Solution {
  static int[][] weigh(int[] weights, int[][] questions) {
    int n = weights.length, size = (int) Math.sqrt(n);  //@ begin
    int[] labels = new int[(n + size - 1) / size];    //@ begin
    for (int i = 0; i < n; i++) labels[i / size] += weights[i];  //@ begin
    int[][] answers = new int[questions.length][];
    for (int q = 0; q < questions.length; q++) {
      int i = questions[q][0], last = questions[q][1], total = 0, readings = 0;
      for (; i <= last && i % size != 0; i++) {       //@ front
        total += weights[i];                          //@ front
        readings++;                                   //@ front
      }
      for (; i <= last && Math.min(n, i + size) - 1 <= last; i += size) {
        total += labels[i / size];                    //@ label
        readings++;                                   //@ label
      }
      for (; i <= last; i++) {                        //@ back
        total += weights[i];                          //@ back
        readings++;                                   //@ back
      }
      answers[q] = new int[] {total, readings};
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<vector<int>> weigh(const vector<int>& weights,
                          const vector<vector<int>>& questions) {
  const int n = weights.size(), size = sqrt(n);       //@ begin
  vector<int> labels((n + size - 1) / size);          //@ begin
  for (int i = 0; i < n; i++) labels[i / size] += weights[i];  //@ begin
  vector<vector<int>> answers;
  for (const auto& q : questions) {
    int i = q[0], last = q[1], total = 0, readings = 0;
    for (; i <= last && i % size != 0; i++) {         //@ front
      total += weights[i];                            //@ front
      readings++;                                     //@ front
    }
    for (; i <= last && min(n, i + size) - 1 <= last; i += size) {
      total += labels[i / size];                      //@ label
      readings++;                                     //@ label
    }
    for (; i <= last; i++) {                          //@ back
      total += weights[i];                            //@ back
      readings++;                                     //@ back
    }
    answers.push_back({total, readings});
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Rounds the root up', js: slip({ size: 'Math.ceil(Math.sqrt(n))' }) },
    { name: 'Misses a last block that is shorter', js: slip({ end: 'i + size - 1' }) },
    { name: 'Takes blocks that stick out', js: slip({ end: 'i' }) },
    { name: 'Reads the first block to its end', js: slip({ one: 'do { total += weights[i]; readings++; i++; } while (i % size !== 0 && i < n);' }) },
  ],
  mistakes: [
    { title: 'Rounding the root', text: 'The root of most numbers is not whole. Here it is rounded down, and with another size the blocks begin at other places.', wrong: 'Rounds the root up', shows: { weights: [6, 1, 2, 4, 3, 1, 5], questions: [[0, 6]] } },
    { title: 'The short block at the end', text: 'If the number of crates is no multiple of the block size, the last block ends with the row. It is still whole when the stretch reaches the last crate.', wrong: 'Misses a last block that is shorter', shows: { weights: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], questions: [[8, 10]] } },
    { title: 'A block that sticks out', text: 'A block may begin in the stretch and end behind it. Then its label holds crates that do not belong to the question.', wrong: 'Takes blocks that stick out', shows: { weights: [8, 1, 1, 9], questions: [[0, 2]] } },
    { title: 'Both ends in one block', text: 'Many solutions read up to the end of the first block, then labels, then the beginning of the last block. If both ends lie in the same block, this reads too much.', wrong: 'Reads the first block to its end', shows: { weights: [2, 7, 1, 8], questions: [[2, 2]] } },
  ],
  questions: [
    { q: 'Why the square root?', a: 'With blocks of size b a question reads up to n / b labels and up to 2b single crates. Small blocks mean many labels, large ones many crates. Near the root of n both are about equal, and their sum is as small as it gets, up to a constant.' },
    { q: 'Why not running totals?', a: 'If the weights never change, totals are better: one subtraction for each question. But one new weight changes all totals behind it. With blocks it changes one crate and one label.' },
    { q: 'What else can a label hold?', a: 'Whatever can be put together from parts: the largest value, the number of zeros, or an amount that is to be added to all crates of the block later. The last idea is used when whole ranges change.' },
  ],
  related: ['add-to-a-range-count-the-large-ones', 'jump-through-a-row-of-springs', 'sum-of-a-range-many-questions', 'range-sums-while-values-change'],
}
