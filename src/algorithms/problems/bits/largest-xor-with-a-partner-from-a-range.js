const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const TOP = 1048575
const widthOf = (boxes, questions) => Math.max(3, Math.max(...boxes, ...questions.map(([plate]) => plate)).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const spot = (first, last) => (first === last ? `only place ${first}` : `places ${first} to ${last}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const wide = (r, n, size) => r.list(size, () => [r.int(0, TOP), r.int(0, Math.floor(n / 10)), n - 1 - r.int(0, Math.floor(n / 10))])

export default {
  rank: 27005,
  title: 'Largest XOR with a partner from a range',
  also: ['maximum xor with an element of a subarray', 'range maximum xor queries', 'persistent trie', 'persistent binary trie', 'xor trie offline queries'],
  level: 'hard',
  sections: ['search-trees', 'range-queries'],
  parts: { bits: 'xor-with-more', 'search-trees': 'tries', 'range-queries': 'count-and-rank' },
  tags: ['trie', 'bit tricks', 'offline queries', 'greedy'],
  topics: ['tries'],
  about: 'Hold a test plate to the signal boxes of a stretch of railway. Which highest reading can it show, for 80,000 plates and stretches?',

  task: [
    'Signal boxes stand in a row beside a railway. Each has 20 levers, and its number in `boxes` says which of them are up: the levers are worth 1, 2, 4, 8 and so on, and the number is the sum of those that are up.',
    'An inspector has test plates with a number of the same kind. Held to a box, a plate shows the worth of all levers in which the two disagree. This reading is the XOR of both numbers.',
    'A question `[plate, first, last]` asks for the highest reading of this plate at the boxes from place `first` to place `last`, both included. The places count from 0. Return the answers in the order of the questions.',
  ],
  call: {
    name: 'highestReadings',
    takes: {
      boxes: { type: 'int[]', label: 'Signal boxes', min: 0, max: TOP, least: 1, upTo: 80000, most: 6 },
      questions: { type: 'int[][]', label: 'Questions: plate, first, last', min: 0, max: TOP, least: 1, upTo: 80000, most: 4 },
    },
    gives: 'int[]',
    valid: ({ boxes, questions }) => {
      for (const q of questions) {
        if (q.length !== 3) return 'A question has three numbers: the plate, the first and the last place.'
        if (q[1] > q[2]) return 'The first place must not lie behind the last one.'
        if (q[2] >= boxes.length) return `The places go from 0 to ${boxes.length - 1}.`
      }
    },
  },
  examples: [
    { in: { boxes: [9, 4, 14, 3, 12], questions: [[6, 0, 4], [6, 1, 3], [10, 2, 2]] }, out: [15, 8, 4], why: 'Plate 6 reads 15, 2, 8, 5 and 10 at the five boxes. Places 1 to 3 have 2, 8 and 5 of these. Plate 10 reads 4 at the 14.' },
    { in: { boxes: [7, 7, 0], questions: [[7, 0, 1], [7, 1, 2], [8, 0, 2]] }, out: [0, 7, 15], why: 'At a box with its own number a plate reads 0. Only the box with 0 disagrees with plate 7.' },
  ],
  limits: [
    { is: '1 to 80,000 boxes and 1 to 80,000 questions', so: 'Holding the plate to every box of the stretch can take 6.4 billion readings.' },
    { is: 'Numbers from 0 to 1,048,575', so: 'These are 20 levers. A way that decides lever by lever takes 20 steps, no matter how long the stretch is.' },
  ],
  hints: [
    'The lever with the highest worth counts more than all below it together. So decide it first: is there a box in the stretch that disagrees with the plate there?',
    'For the next lever only the boxes that fit so far are left. You never need to know all of them. Is there one that stands in the stretch? That is the whole question.',
    'Forget `first` for a moment and take only the boxes up to `last`. If you know the newest box for each beginning of a number, a single comparison with `first` tells whether the stretch has such a box.',
  ],
  asks: {
    views: { boxes: { type: 'row', label: 'boxes' }, bits: { type: 'grid', label: 'levers of a plate and a box' } },
    *steps({ boxes, questions }) {
      const draw = (say, tone, plate, box) => ({ say, boxes: { cells: boxes, tone }, bits: { rows: plate === undefined ? [0, 0, 0].map(() => Array(4).fill('')) : [plate, box, plate ^ box].map((x) => bitsOf(x, 4)), top: worthOf(4), left: ['plate', 'box', 'reading'], tone: plate === undefined ? {} : { now: worthOf(4).flatMap((w, c) => ((plate ^ box) & w ? [[2, c]] : [])) } } })
      yield draw('Five boxes beside the track. The number says which levers are up. The places count from 0.', {})
      yield draw('Plate 6 and all five boxes. It disagrees with box 9 at every lever: 8 + 4 + 2 + 1 = 15.', { now: [0] }, 6, 9)
      yield draw('Plate 6 again, but only places 1 to 3. The good box at place 0 does not count now.', { bad: [0], gone: [4] }, 6, 9)
      yield draw('The plate reads 2, 8 and 5 at these three. The highest reading is 8.', { now: [2], pair: [1, 3], gone: [0, 4] }, 6, 14)
      yield draw('Plate 10 and only place 2. They disagree at one lever, and it is worth 4.', { now: [2], gone: [0, 1, 3, 4] }, questions[2][0], 14)
      yield draw('Return one answer for each question, in their order: 15, 8, 4.', {})
    },
  },
  hidden: [
    { name: 'One box that agrees', in: { boxes: [0], questions: [[0, 0, 0]] }, breaks: 'A stretch of one box where nothing disagrees. The best is then 0, and −1 or nothing at all would be wrong.' },
    { name: 'The best stands at the start', in: { boxes: [8, 5, 6, 4], questions: [[7, 0, 3], [7, 1, 3], [0, 1, 2]] }, breaks: 'Asking whether the newest box stands behind `first`, not at `first` or behind it. The 8 stands right at the start.', catches: ['Leaves out the first box of the stretch'] },
    { name: 'The best stands at the end', in: { boxes: [5, 6, 4, 8], questions: [[7, 0, 3], [7, 0, 2], [3, 1, 3]] }, breaks: 'Leaving out the last box. Both ends belong to the stretch, and here the 8 stands at the far end.', catches: ['Leaves out the last box of the stretch'] },
    { name: 'The good one comes too early', in: { boxes: [16, 1, 2, 3], questions: [[1, 1, 3], [2, 2, 3], [0, 0, 1]] }, breaks: 'Searching everything up to `last`. The 16 would be the best for each plate, but it stands before two of the stretches.', catches: ['Forgets where the stretch begins'] },
    { name: 'The same number twice', in: { boxes: [12, 3, 12, 3], questions: [[3, 1, 2], [12, 2, 3], [3, 1, 3]] }, breaks: 'Keeping the first box of each kind. A 12 stands at place 0, but the one that counts for places 1 to 2 is the later one.', catches: ['Remembers the first box of a kind, not the newest'] },
    { name: 'The largest number is no help', in: { boxes: [15, 8, 14, 9], questions: [[15, 0, 3], [14, 0, 2], [9, 2, 3]] }, breaks: 'Taking the largest number. Plate 15 reads 0 there, and 7 at the 8.', catches: ['Takes the largest number of the stretch'] },
    { name: 'Far away is not different', in: { boxes: [8, 15, 0], questions: [[7, 0, 1], [8, 1, 2], [16, 0, 2]] }, breaks: 'Taking the number with the largest distance. 15 is 8 away from 7 and reads 8. The 8 is only 1 away and reads 15.', catches: ['Takes the number that is farthest away'] },
    { name: 'The ends come in any order', in: { boxes: [1, 2, 4, 8], questions: [[0, 0, 3], [0, 0, 0], [0, 0, 2], [0, 0, 1]] }, breaks: 'Sorting the questions and then returning the answers sorted as well.', catches: ['Returns the answers in the order of the ends'] },
    { name: 'Only the lever worth most', in: { boxes: [524288, 1048575, 0, 524287], questions: [[1048575, 0, 3], [0, 2, 3], [524288, 0, 1], [524287, 1, 3]] }, breaks: 'Beginning one lever too low. The highest is worth 524,288, and it decides each of these.', catches: ['Leaves out the last box of the stretch', 'Forgets where the stretch begins'] },
    { name: 'Largest size, by chance', size: 80000, make: 'random', breaks: 'Holding the plate to every box. The stretches begin in the first quarter and end in the last one, so they have 60,000 boxes on average.', catches: ['each-box'] },
    { name: 'Largest size, long stretches', size: 80000, make: (r, n) => ({ boxes: r.ints(n, 0, TOP), questions: wide(r, n, n) }), breaks: 'Going through the stretch each time. Almost all boxes belong to every question, which makes almost 6 billion readings.', catches: ['each-box'] },
    { name: 'Largest size, all boxes the same', size: 80000, make: (r, n) => ({ boxes: Array(n).fill(TOP), questions: wide(r, n, n) }), want: ({ questions }) => questions.map(([plate]) => TOP - plate), breaks: 'Hoping that many different numbers are there. Here every box goes the same way down the tree.', catches: ['each-box'] },
    { name: 'Largest size, in order, short stretches', size: 80000, make: (r, n) => ({ boxes: range(0, n).map((i) => i * 10), questions: r.list(n, () => { const a = r.int(0, n - 1); return [r.int(0, TOP), a, Math.min(n - 1, a + r.int(0, 20))] }) }), breaks: 'Missing one of the ends. With at most 21 neighbours in a stretch, every box at its edge matters.', catches: ['Leaves out the first box of the stretch', 'Leaves out the last box of the stretch'] },
  ],
  random: (r, n) => {
    const size = n || r.int(1, 6), top = n ? TOP : r.pick([3, 7, 15])
    return { boxes: r.ints(size, 0, top), questions: r.list(n || r.int(1, 4), () => { const part = n ? size >> 2 : 0, a = r.int(0, part || size - 1), b = r.int(part && size - 1 - part, size - 1); return [r.int(0, top), Math.min(a, b), Math.max(a, b)] }) }
  },

  approaches: [
    {
      id: 'each-box',
      name: 'Hold the plate to each box',
      time: 'O(q · n)', space: 'O(1)', growth: false,
      cost: 'Each of the q questions looks at every box of its stretch, at most n. With 1,000 boxes and 1,000 questions that is a million readings, with 80,000 of both 6.4 billion.',
      idea: [
        'For each question go from the first place to the last one. The XOR of plate and box is the reading. Keep the highest.',
      ],
      right: 'Every box of the stretch is looked at, and no other. So the highest reading is among those that were compared.',
      use: 'For short stretches or few questions, and to check the quicker ways.',
      views: { boxes: { type: 'row', label: 'boxes' }, bits: { type: 'grid', label: 'levers' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ boxes, questions }) {
        const width = widthOf(boxes, questions), answers = [], blank = Array(width).fill('')
        const draw = (at, say, vars, tone, rows, lit = []) => ({ at, say, vars, boxes: { cells: boxes, tone }, bits: { rows: rows.map((x) => (x === null ? blank : bitsOf(x, width))), top: worthOf(width), left: ['plate', 'box', 'reading'], tone: { now: lit } }, answers: { cells: [...answers] } })
        yield draw('begin', 'Nothing is prepared. Each question is worked out on its own. The places count from 0.', {}, {}, [null, null, null])
        for (const [plate, first, last] of questions) {
          let best = 0
          const out = boxes.flatMap((_, i) => (i < first || i > last ? [i] : []))
          for (let i = first; i <= last; i++) {
            const reading = boxes[i] ^ plate, old = best, better = reading > best
            best = Math.max(best, reading)
            yield draw(['read', ...(better ? ['better'] : [])], `${i === first ? `Plate ${plate}, ${spot(first, last)}. ` : ''}Box ${boxes[i]} reads ${reading}${better ? `, the highest so far` : reading === old ? (old ? `, as much as the best` : ', nothing disagrees') : `, less than ${old}`}.`, { plate, best }, { now: [i], gone: out }, [plate, boxes[i], reading], worthOf(width).flatMap((w, c) => (reading & w ? [[2, c]] : [])))
          }
          answers.push(best)
        }
        yield draw('end', `All questions are answered: ${list(answers)}.`, {}, {}, [null, null, null])
        return answers
      },
      code: {
        python: `
def highest_readings(boxes, questions):
    answers = []                               #@ begin
    for plate, first, last in questions:
        best = 0
        for i in range(first, last + 1):
            reading = boxes[i] ^ plate         #@ read
            if reading > best:
                best = reading                 #@ better
        answers.append(best)
    return answers                             #@ end
`,
        js: `
function highestReadings(boxes, questions) {
  const answers = [];                          //@ begin
  for (const [plate, first, last] of questions) {
    let best = 0;
    for (let i = first; i <= last; i++) {
      const reading = boxes[i] ^ plate;        //@ read
      if (reading > best) best = reading;      //@ better
    }
    answers.push(best);
  }
  return answers;                              //@ end
}
`,
        java: `
class Solution {
  static int[] highestReadings(int[] boxes, int[][] questions) {
    int[] answers = new int[questions.length];   //@ begin
    for (int q = 0; q < questions.length; q++) {
      int plate = questions[q][0], best = 0;
      for (int i = questions[q][1]; i <= questions[q][2]; i++) {
        int reading = boxes[i] ^ plate;        //@ read
        if (reading > best) best = reading;    //@ better
      }
      answers[q] = best;
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> highestReadings(const vector<int>& boxes,
                            const vector<vector<int>>& questions) {
  vector<int> answers;                         //@ begin
  for (const auto& question : questions) {
    int plate = question[0], best = 0;
    for (int i = question[1]; i <= question[2]; i++) {
      int reading = boxes[i] ^ plate;          //@ read
      if (reading > best) best = reading;      //@ better
    }
    answers.push_back(best);
  }
  return answers;                              //@ end
}
`,
      },
    },
    {
      id: 'newest-place',
      name: 'A tree of levers that knows the newest box',
      time: 'O((n + q) · b + q log q)', space: 'O(V + q)', growth: false,
      cost: 'b is 20, the number of levers, and V is 1,048,576, the number of different settings. Each box and each question goes down the tree once. The q questions are sorted by their end.',
      idea: [
        'Sort the questions by their last place and answer them in this order. Then you can put the boxes into a tree one by one, and for each question the tree has exactly the boxes up to its end.',
        'The tree decides on the lever worth most first. Each node stands for all boxes whose numbers begin alike, and it remembers the newest place that came by.',
        'A question goes down and wants to disagree at every lever. May it turn into the good branch? Only if a box of the stretch is in there. Compare the newest place in this branch with `first`, and you know.',
      ],
      right: 'All boxes in the tree stand at `last` or before it. If the newest one in a branch is not before `first`, it lies in the stretch. If it is, all others in this branch are even older, and none of them lies in it. And a lever that disagrees is worth more than all lower ones together, so the good branch is always the right choice.',
      use: 'When all questions are known from the start. The tree is one plain array, because the node below a node has twice its number, or one more.',
      views: { boxes: { type: 'row', label: 'boxes' }, tree: { type: 'tree', label: 'levers, highest first; below: newest place' }, answers: { type: 'row', label: 'answers' } },
      *steps({ boxes, questions }) {
        const width = widthOf(boxes, questions), cells = [''], next = [{}], newest = [-1], answers = questions.map(() => '')
        const order = questions.map((_, q) => q).sort((a, b) => questions[a][2] - questions[b][2] || a - b)
        let placed = 0
        const draw = (at, say, vars, tone, lit) => ({ at, say, vars, boxes: { cells: boxes, tone: { gone: range(placed, boxes.length), ...tone } }, tree: { cells: [...cells], kids: next.map((ways) => [0, 1].flatMap((d) => (ways[d] === undefined ? [] : [ways[d]]))), root: 0, notes: Object.fromEntries(newest.flatMap((p, i) => (i && p >= 0 ? [[i, `${p}`]] : []))), tone: lit }, answers: { cells: [...answers] } })
        yield draw('begin', `The tree is empty. Take the questions by their end: ${list(order.map((q) => questions[q][2]))}. The places count from 0.`, {}, {}, {})
        for (const q of order) {
          const [plate, first, last] = questions[q], fresh = range(placed, last + 1), touched = new Set()
          for (; placed <= last; placed++) {
            let node = 0
            for (const d of bitsOf(boxes[placed], width)) {
              if (next[node][d] === undefined) { next[node][d] = cells.length; cells.push(`${d}`); next.push({}); newest.push(-1) }
              node = next[node][d]
              newest[node] = placed
              touched.add(node)
            }
          }
          const inside = { pair: range(first, last + 1) }
          if (fresh.length) yield draw('put', `The next question ends at place ${last}. Put in ${list(fresh.map((i) => boxes[i]))}. Each node on the way notes the place.`, { plate, first, last }, { now: fresh }, { now: [...touched] })
          let node = 0, reading = 0
          const way = []
          for (const [c, d] of bitsOf(plate, width).entries()) {
            const worth = 2 ** (width - 1 - c), good = next[node][1 - d], place = good === undefined ? -1 : newest[good], wins = place >= first
            node = next[node][wins ? 1 - d : d]
            if (wins) reading += worth
            const say = `${c ? '' : `Plate ${plate}, ${spot(first, last)}. `}Lever ${worth}: want a ${1 - d}. ${place < 0 ? 'No box is there.' : `Its newest box is at ${place}, ${wins ? `not before ${first}. That gives ${worth}.` : `before ${first}. So none counts.`}`}`
            yield draw(['want', ...(wins ? [] : ['turn'])], say, { plate, first, last }, inside, { kept: [...way], [wins ? 'good' : 'now']: [node], ...(good !== undefined && !wins ? { bad: [good] } : {}) })
            way.push(node)
          }
          answers[q] = reading
          yield draw('answer', `The way ends at a box with ${plate ^ reading}. Its reading is ${reading}, the answer to question ${q + 1}.`, { plate, first, last }, { good: [newest[node]] }, { good: way })
        }
        yield draw('end', `All questions are answered: ${list(answers)}.`, {}, {}, {})
        return answers
      },
      code: {
        python: `
def highest_readings(boxes, questions):
    top = 1 << 20
    newest = [-1] * (2 * top)                  #@ begin
    answers = [0] * len(questions)
    placed = 0
    for q in sorted(range(len(questions)), key=lambda q: questions[q][2]):
        plate, first, last = questions[q]
        while placed <= last:
            node = top + boxes[placed]
            while node > 0:
                newest[node] = placed          #@ put
                node >>= 1
            placed += 1
        node = 1
        for lever in range(19, -1, -1):
            node = 2 * node + 1 - (plate >> lever & 1)   #@ want
            if newest[node] < first:
                node ^= 1                      #@ turn
        answers[q] = plate ^ (node - top)      #@ answer
    return answers                             #@ end
`,
        js: `
function highestReadings(boxes, questions) {
  const top = 1 << 20;
  const newest = new Int32Array(2 * top).fill(-1);   //@ begin
  const answers = new Array(questions.length);
  const order = questions.map((_, q) => q);
  order.sort((a, b) => questions[a][2] - questions[b][2]);
  let placed = 0;
  for (const q of order) {
    const [plate, first, last] = questions[q];
    for (; placed <= last; placed++) {
      for (let node = top + boxes[placed]; node > 0; node >>= 1) {
        newest[node] = placed;                 //@ put
      }
    }
    let node = 1;
    for (let lever = 19; lever >= 0; lever--) {
      node = 2 * node + 1 - ((plate >> lever) & 1);   //@ want
      if (newest[node] < first) node ^= 1;     //@ turn
    }
    answers[q] = plate ^ (node - top);         //@ answer
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] highestReadings(int[] boxes, int[][] questions) {
    int top = 1 << 20, placed = 0;
    int[] newest = new int[2 * top];
    Arrays.fill(newest, -1);                   //@ begin
    int[] answers = new int[questions.length];
    Integer[] order = new Integer[questions.length];
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(order, (a, b) -> questions[a][2] - questions[b][2]);
    for (int q : order) {
      int plate = questions[q][0], first = questions[q][1], last = questions[q][2];
      for (; placed <= last; placed++) {
        for (int node = top + boxes[placed]; node > 0; node >>= 1) {
          newest[node] = placed;               //@ put
        }
      }
      int node = 1;
      for (int lever = 19; lever >= 0; lever--) {
        node = 2 * node + 1 - (plate >> lever & 1);   //@ want
        if (newest[node] < first) node ^= 1;   //@ turn
      }
      answers[q] = plate ^ (node - top);       //@ answer
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> highestReadings(const vector<int>& boxes,
                            const vector<vector<int>>& questions) {
  const int top = 1 << 20;
  vector<int> newest(2 * top, -1);             //@ begin
  vector<int> answers(questions.size()), order(questions.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(),
       [&](int a, int b) { return questions[a][2] < questions[b][2]; });
  int placed = 0;
  for (int q : order) {
    const int plate = questions[q][0], first = questions[q][1], last = questions[q][2];
    for (; placed <= last; placed++) {
      for (int node = top + boxes[placed]; node > 0; node >>= 1) {
        newest[node] = placed;                 //@ put
      }
    }
    int node = 1;
    for (int lever = 19; lever >= 0; lever--) {
      node = 2 * node + 1 - (plate >> lever & 1);   //@ want
      if (newest[node] < first) node ^= 1;     //@ turn
    }
    answers[q] = plate ^ (node - top);         //@ answer
  }
  return answers;                              //@ end
}
`,
      },
    },
    {
      id: 'notes-per-box',
      name: 'Keep the tree of every moment',
      time: 'O((n + q) · b)', space: 'O(n · b)', growth: false,
      cost: 'b is 20, the number of levers. Each box writes one row with 20 notes, and each question reads at most 20 of them. That makes 3.2 million steps for the largest input, and 1.6 million notes.',
      idea: [
        'The tree changes with every box, and a question needs the tree of the moment when box `last` was the newest. Copies of the whole tree would be far too much. But a new box only changes its own way from the top to the bottom.',
        'So write down just this way, as a row of notes. The note at a lever says: of all earlier boxes that agree with me above this lever and disagree here, which one is the newest? That is where the other branch goes.',
        'To fill a row, go along with the box before. As long as both agree, its notes are right for you too. Where they disagree, note this box and go on with the one that its own note names.',
        'A question begins in the row of `last`. At a lever where box and plate agree, look at the note. If that place is not before `first`, jump to it.',
      ],
      right: 'While going down, you always stand at the newest box up to `last` that has the levers chosen so far. Every other box with these levers is older, so the newest one that differs at the next lever is exactly the one in the note. If it stands before `first`, no box of the stretch differs here. Otherwise the jump wins this lever, and the box it leads to is again the newest of its kind.',
      use: 'When questions have to be answered at once, because the next one depends on the answer, or while new boxes are still being added at the end.',
      views: { bits: { type: 'grid', label: 'levers of each box' }, jump: { type: 'grid', label: 'notes: newest box that differs first here' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ boxes, questions }) {
        const width = widthOf(boxes, questions), top = worthOf(width), n = boxes.length, answers = [], jump = []
        const left = boxes.map((b, i) => `${i}: ${b}`), blank = Array(width).fill('')
        const draw = (at, say, vars, lit = {}, notes = {}) => ({ at, say, vars, bits: { rows: boxes.map((b) => bitsOf(b, width)), top, left, tone: lit }, jump: { rows: boxes.map((_, i) => (jump[i] ? jump[i].map((p) => (p < 0 ? '–' : p)) : blank)), top, left: boxes.map((_, i) => `${i}`), tone: notes }, answers: { cells: [...answers] } })
        yield draw('begin', `Every box gets a row of notes. ${width < 20 ? `No lever above ${top[0]} is up anywhere, so the picture leaves those out. ` : ''}Places count from 0.`, {})
        for (let place = 0; place < n; place++) {
          const row = Array(width).fill(-1), met = [], box = bitsOf(boxes[place], width)
          let old = place - 1, copied = false, c = 0
          for (; c < width && old >= 0; c++) {
            if (bitsOf(boxes[old], width)[c] !== box[c]) { row[c] = old; met.push([old, c]); old = jump[old][c] } else { row[c] = jump[old][c]; copied = true }
          }
          jump.push(row)
          const twin = old >= 0 ? ` Place ${old} has the same number, so the rest is copied.` : ''
          yield draw([...(copied ? ['copy'] : []), ...(met.length ? ['note'] : [])], `${place ? `Box ${boxes[place]}.${met.map(([p, c]) => ` Place ${p} differs first at ${top[c]}.`).join('')}${twin}` : `Box ${boxes[0]} is the first. There is no earlier one, so all its notes stay empty.`}`, { place }, { now: box.map((_, c) => [place, c]), pair: met }, { now: met.map(([, c]) => [place, c]) })
        }
        for (const [q, [plate, first, last]] of questions.entries()) {
          let at = last
          const digits = bitsOf(plate, width), out = boxes.flatMap((_, i) => (i < first || i > last ? digits.map((_, c) => [i, c]) : [])), won = []
          yield draw('start', `Plate ${plate} is ${digits.join('')}, ${spot(first, last)}. Begin at the newest box, place ${last}.`, { plate, first, at }, { now: digits.map((_, c) => [at, c]), gone: out }, {})
          for (let c = 0; c < width; c++) {
            const same = bitsOf(boxes[at], width)[c] === digits[c], to = jump[at][c], go = same && to >= first, from = at
            if (go) at = to
            if (!same || go) won.push(c)
            const say = !same ? `Lever ${top[c]}: place ${at} disagrees with the plate already. Stay.` : go ? `Lever ${top[c]}: place ${from} agrees. Its note says ${to}, which is in the stretch. Jump there.` : `Lever ${top[c]}: place ${at} agrees. ${to < 0 ? 'The note is empty' : `The note says ${to}, which is before ${first}`}. Stay, this lever gives nothing.`
            yield draw(['look', ...(go ? ['jump'] : [])], say, { plate, first, at }, { good: won.map((x) => [at, x]), ...(won.includes(c) ? {} : { now: [[at, c]] }), gone: out.filter(([i, x]) => i !== at || x > c) }, same ? { [go ? 'good' : 'bad']: [[from, c]] } : {})
          }
          answers.push(boxes[at] ^ plate)
          yield draw('answer', `Place ${at} is the best partner. ${boxes[at]} XOR ${plate} is ${boxes[at] ^ plate}, the answer to question ${q + 1}.`, { plate, first, at }, { good: digits.map((_, c) => [at, c]) }, {})
        }
        yield draw('end', `All questions are answered: ${list(answers)}.`, {})
        return answers
      },
      code: {
        python: `
def highest_readings(boxes, questions):
    jump = []                                  #@ begin
    for place, box in enumerate(boxes):
        row, old = [-1] * 20, place - 1
        for lever in range(19, -1, -1):
            if old < 0:
                break
            note = jump[old][lever]
            if (boxes[old] ^ box) >> lever & 1:
                row[lever] = old               #@ note
                old = note
            else:
                row[lever] = note              #@ copy
        jump.append(row)
    answers = []
    for plate, first, last in questions:
        at = last                              #@ start
        for lever in range(19, -1, -1):
            note = jump[at][lever]             #@ look
            if note >= first and not (boxes[at] ^ plate) >> lever & 1:
                at = note                      #@ jump
        answers.append(boxes[at] ^ plate)      #@ answer
    return answers                             #@ end
`,
        js: `
function highestReadings(boxes, questions) {
  const jump = new Int32Array(20 * boxes.length).fill(-1);   //@ begin
  for (let place = 0; place < boxes.length; place++) {
    let old = place - 1;
    for (let lever = 19; lever >= 0 && old >= 0; lever--) {
      const note = jump[20 * old + lever];
      if (((boxes[old] ^ boxes[place]) >> lever) & 1) {
        jump[20 * place + lever] = old;        //@ note
        old = note;
      } else {
        jump[20 * place + lever] = note;       //@ copy
      }
    }
  }
  return questions.map(([plate, first, last]) => {   //@ end
    let at = last;                             //@ start
    for (let lever = 19; lever >= 0; lever--) {
      const note = jump[20 * at + lever];      //@ look
      if (note >= first && !(((boxes[at] ^ plate) >> lever) & 1)) {
        at = note;                             //@ jump
      }
    }
    return boxes[at] ^ plate;                  //@ answer
  });
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] highestReadings(int[] boxes, int[][] questions) {
    int[] jump = new int[20 * boxes.length];
    Arrays.fill(jump, -1);                     //@ begin
    for (int place = 0; place < boxes.length; place++) {
      int old = place - 1;
      for (int lever = 19; lever >= 0 && old >= 0; lever--) {
        int note = jump[20 * old + lever];
        if (((boxes[old] ^ boxes[place]) >> lever & 1) == 1) {
          jump[20 * place + lever] = old;      //@ note
          old = note;
        } else {
          jump[20 * place + lever] = note;     //@ copy
        }
      }
    }
    int[] answers = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int plate = questions[q][0], first = questions[q][1];
      int at = questions[q][2];                //@ start
      for (int lever = 19; lever >= 0; lever--) {
        int note = jump[20 * at + lever];      //@ look
        if (note >= first && ((boxes[at] ^ plate) >> lever & 1) == 0) {
          at = note;                           //@ jump
        }
      }
      answers[q] = boxes[at] ^ plate;          //@ answer
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> highestReadings(const vector<int>& boxes,
                            const vector<vector<int>>& questions) {
  const int n = boxes.size();
  vector<int> jump(20 * n, -1);                //@ begin
  for (int place = 0; place < n; place++) {
    int old = place - 1;
    for (int lever = 19; lever >= 0 && old >= 0; lever--) {
      const int note = jump[20 * old + lever];
      if ((boxes[old] ^ boxes[place]) >> lever & 1) {
        jump[20 * place + lever] = old;        //@ note
        old = note;
      } else {
        jump[20 * place + lever] = note;       //@ copy
      }
    }
  }
  vector<int> answers;
  for (const auto& question : questions) {
    const int plate = question[0], first = question[1];
    int at = question[2];                      //@ start
    for (int lever = 19; lever >= 0; lever--) {
      const int note = jump[20 * at + lever];   //@ look
      if (note >= first && ((boxes[at] ^ plate) >> lever & 1) == 0) {
        at = note;                             //@ jump
      }
    }
    answers.push_back(boxes[at] ^ plate);      //@ answer
  }
  return answers;                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets where the stretch begins',
      js: `
function highestReadings(boxes, questions) {
  const top = 1 << 20, newest = new Int32Array(2 * top).fill(-1), answers = [];
  const order = questions.map((_, q) => q).sort((a, b) => questions[a][2] - questions[b][2]);
  let placed = 0;
  for (const q of order) {
    const [plate, first, last] = questions[q];
    for (; placed <= last; placed++) {
      for (let node = top + boxes[placed]; node > 0; node >>= 1) newest[node] = placed;
    }
    let node = 1;
    for (let lever = 19; lever >= 0; lever--) {
      node = 2 * node + 1 - ((plate >> lever) & 1);
      if (newest[node] < 0) node ^= 1;
    }
    answers[q] = plate ^ (node - top);
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves out the first box of the stretch',
      js: `
function highestReadings(boxes, questions) {
  const top = 1 << 20, newest = new Int32Array(2 * top).fill(-1), answers = [];
  const order = questions.map((_, q) => q).sort((a, b) => questions[a][2] - questions[b][2]);
  let placed = 0;
  for (const q of order) {
    const [plate, first, last] = questions[q];
    for (; placed <= last; placed++) {
      for (let node = top + boxes[placed]; node > 0; node >>= 1) newest[node] = placed;
    }
    let node = 1;
    for (let lever = 19; lever >= 0; lever--) {
      node = 2 * node + 1 - ((plate >> lever) & 1);
      if (newest[node] <= first) node ^= 1;
    }
    answers[q] = plate ^ (node - top);
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves out the last box of the stretch',
      js: `
function highestReadings(boxes, questions) {
  const top = 1 << 20, newest = new Int32Array(2 * top).fill(-1), answers = [];
  const order = questions.map((_, q) => q).sort((a, b) => questions[a][2] - questions[b][2]);
  let placed = 0;
  for (const q of order) {
    const [plate, first, last] = questions[q];
    for (; placed < last; placed++) {
      for (let node = top + boxes[placed]; node > 0; node >>= 1) newest[node] = placed;
    }
    let node = 1;
    for (let lever = 19; lever >= 0; lever--) {
      node = 2 * node + 1 - ((plate >> lever) & 1);
      if (newest[node] < first) node ^= 1;
    }
    answers[q] = plate ^ (node - top);
  }
  return answers;
}
`,
    },
    {
      name: 'Remembers the first box of a kind, not the newest',
      js: `
function highestReadings(boxes, questions) {
  const top = 1 << 20, seen = new Int32Array(2 * top).fill(-1), answers = [];
  const order = questions.map((_, q) => q).sort((a, b) => questions[a][2] - questions[b][2]);
  let placed = 0;
  for (const q of order) {
    const [plate, first, last] = questions[q];
    for (; placed <= last; placed++) {
      for (let node = top + boxes[placed]; node > 0; node >>= 1) if (seen[node] < 0) seen[node] = placed;
    }
    let node = 1;
    for (let lever = 19; lever >= 0; lever--) {
      node = 2 * node + 1 - ((plate >> lever) & 1);
      if (seen[node] < first) node ^= 1;
    }
    answers[q] = plate ^ (node - top);
  }
  return answers;
}
`,
    },
    {
      name: 'Takes the largest number of the stretch',
      js: `
function highestReadings(boxes, questions) {
  const rows = [boxes];
  for (let long = 1; 2 * long <= boxes.length; long *= 2) {
    const old = rows.at(-1);
    rows.push(Array.from({ length: boxes.length - 2 * long + 1 }, (_, i) => Math.max(old[i], old[i + long])));
  }
  return questions.map(([plate, first, last]) => {
    const k = Math.floor(Math.log2(last - first + 1));
    return plate ^ Math.max(rows[k][first], rows[k][last - 2 ** k + 1]);
  });
}
`,
    },
    {
      name: 'Takes the number that is farthest away',
      js: `
function highestReadings(boxes, questions) {
  const build = (pick) => {
    const rows = [boxes];
    for (let long = 1; 2 * long <= boxes.length; long *= 2) {
      const old = rows.at(-1);
      rows.push(Array.from({ length: boxes.length - 2 * long + 1 }, (_, i) => pick(old[i], old[i + long])));
    }
    return rows;
  };
  const high = build(Math.max), low = build(Math.min);
  return questions.map(([plate, first, last]) => {
    const k = Math.floor(Math.log2(last - first + 1)), end = last - 2 ** k + 1;
    const a = Math.min(low[k][first], low[k][end]), b = Math.max(high[k][first], high[k][end]);
    return plate ^ (Math.abs(a - plate) > Math.abs(b - plate) ? a : b);
  });
}
`,
    },
    {
      name: 'Returns the answers in the order of the ends',
      js: `
function highestReadings(boxes, questions) {
  const top = 1 << 20, newest = new Int32Array(2 * top).fill(-1), answers = [];
  let placed = 0;
  for (const [plate, first, last] of [...questions].sort((a, b) => a[2] - b[2])) {
    for (; placed <= last; placed++) {
      for (let node = top + boxes[placed]; node > 0; node >>= 1) newest[node] = placed;
    }
    let node = 1;
    for (let lever = 19; lever >= 0; lever--) {
      node = 2 * node + 1 - ((plate >> lever) & 1);
      if (newest[node] < first) node ^= 1;
    }
    answers.push(plate ^ (node - top));
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Building a new tree for each question', text: 'A tree with only the boxes of the stretch gives the right answer. But putting 50,000 boxes in takes longer than reading them once. The tree only pays if many questions share it.' },
    { title: 'Forgetting the left end', text: 'The boxes up to `last` are in the tree, and so are those before `first`. A branch that is not empty may hold only boxes that stand too early.', wrong: 'Forgets where the stretch begins', shows: { boxes: [8, 1, 2], questions: [[1, 1, 2]] } },
    { title: 'Keeping the first place of a branch', text: 'If a number stands at place 0 and again at place 2, the 0 says nothing about a stretch from 1 to 2. Overwrite the place each time a box comes by.', wrong: 'Remembers the first box of a kind, not the newest', shows: { boxes: [5, 2, 5], questions: [[2, 1, 2]] } },
    { title: 'Taking the number farthest away', text: 'XOR does not measure a distance. 7 and 8 are neighbours and disagree at four levers. 7 and 15 lie far apart and disagree at one.', wrong: 'Takes the number that is farthest away', shows: { boxes: [15, 8], questions: [[7, 0, 1]] } },
    { title: 'Mixing up the order of the answers', text: 'Sorting the questions changes their order. Sort their numbers, not the questions, and write each answer to the place its question had.', wrong: 'Returns the answers in the order of the ends', shows: { boxes: [1, 6], questions: [[0, 0, 1], [0, 0, 0]] } },
  ],
  questions: [
    { q: 'How does this work with counters instead of places?', a: 'Each version of the tree counts how many boxes went through a node. The version of `last` minus the version just before `first` gives the number of boxes of the stretch in there. If it is above 0, the branch may be taken. That also answers how many boxes reach a given reading.' },
    { q: 'What if I want the smallest reading?', a: 'Then you want to agree at every lever. Go into the branch with the same digit if its newest box is not before `first`, and into the other one if it is.' },
    { q: 'Is there a middle way without versions and without sorting?', a: 'Yes. Let each node keep all places that came by, which are in order by themselves. A binary search finds the first one that is not before `first`, and you check that it is not behind `last`. That costs a logarithm more for each lever.' },
    { q: 'What if a box can change?', a: 'Then the rows behind it are no longer right. Cut the railway into blocks of a few hundred boxes with a small tree each, or use a tree over the places whose nodes have a tree of levers of their own.' },
    { q: 'Why does a row of 20 notes stand for a whole tree?', a: 'Because all nodes off the way of the new box are the same as before. A note names the box that was newest there, and the row of that box has everything below it.' },
  ],
  related: ['largest-xor-of-two-numbers', 'search-tree-with-all-its-versions', 'largest-xor-of-a-stretch', 'count-pairs-with-small-xor'],
}
