const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const kinds = (n) => (n === 1 ? '1 species' : `${n} different species`)
const different = (birds, [first, last]) => new Set(birds.slice(first, last + 1)).size
const asked = ([first, last]) => (first === last ? `Minute ${first} alone` : `Minutes ${first} to ${last}`)

export default {
  rank: 412,
  title: 'How many different values in a range',
  known: ["Mo's algorithm", 'square root decomposition'],
  also: ['distinct values query', 'range distinct query', 'count distinct elements in subarray'],
  level: 'hard',
  sections: ['range-queries'],
  tags: ['offline queries', 'square root blocks', 'fenwick tree', 'hash map', 'sorting'],
  topics: ['fenwick-trees', 'sorting', 'hash-tables'],
  about: 'Many questions about one list: how many different values stand between two of its places? All questions are known beforehand.',

  task: [
    'A bird watcher notes one number per minute, for the species that was at the feeder. The notes are the list `birds`, and the first minute is minute 0. Afterwards many people ask: how many different species came from one minute to another?',
    'Every entry of `ranges` is such a question, `[first, last]`, with both minutes included. Return the list of the answers, in the order of the questions. You know all questions before you give the first answer, and the notes never change.',
  ],
  call: {
    name: 'speciesInRanges',
    takes: {
      birds: { type: 'int[]', label: 'Species, minute by minute', min: 1, max: 100000, least: 1, upTo: 100000, most: 8 },
      ranges: { type: 'int[][]', label: 'Questions: [first, last]', min: 0, max: 99999, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'int[]',
    valid({ birds, ranges }) {
      for (const r of ranges) {
        if (r.length !== 2) return 'Questions: each one needs two minutes, the first and the last.'
        if (r[0] > r[1]) return `Questions: ${r[0]} to ${r[1]} ends before it begins.`
        if (r[1] >= birds.length) return `Questions: there is no minute ${r[1]}. The last one is ${birds.length - 1}.`
      }
    },
  },
  examples: [
    { in: { birds: [3, 5, 3, 8, 5, 5, 2], ranges: [[3, 6], [0, 2], [2, 3], [1, 5]] }, out: [3, 2, 2, 3], why: 'From minute 3 to 6 came 8, 5, 5, 2, so three species. From 0 to 2 came 3, 5, 3: the 3 was there twice and counts once.' },
    { in: { birds: [4, 4, 9, 4], ranges: [[0, 3], [0, 1], [1, 2]] }, out: [2, 1, 2], why: 'In all four minutes only 4 and 9 came. The first two minutes belong to the 4 alone.' },
  ],
  limits: [
    { is: '1 to 100,000 minutes', so: 'A single question can be about the whole list.' },
    { is: '1 to 100,000 questions', so: 'Walking through the range for each question takes up to 10 billion steps.' },
    { is: 'Species with the numbers 1 to 100,000', so: 'Small enough for one counter per species.' },
  ],
  hints: [
    'You know the answer for minutes 3 to 8. How much work is it to get the one for minutes 4 to 9 out of it?',
    'Nobody forces you to answer the questions in their order. Which order keeps the steps from one question to the next small?',
    'Another way: fix the last minute. A species that came several times until then needs to count only once. Which of its minutes is the best one to mark, so that you can tell whether it lies in the range?',
  ],
  asks: {
    views: { birds: { type: 'row', label: 'birds: the place is the minute' }, answer: { type: 'row', label: 'answers', index: false } },
    *steps({ birds }) {
      const out = [3, 2, 2, 3], draw = (say, state, known) => ({ say, vars: {}, birds: { cells: birds, ...state }, answer: { cells: out.map((x, i) => (i < known ? x : null)), tone: known ? { good: known === 1 ? [0] : range(0, 4) } : {} } })
      yield draw('Seven minutes, and the species that was at the feeder in each of them.', {}, 0)
      yield draw('First question: minutes 3 to 6. There are four notes, 8, 5, 5 and 2.', { span: { question: [3, 6] }, tone: { now: range(3, 7) } }, 0)
      yield draw('The second 5 is not a new species. It does not count again, so the answer is 3.', { span: { question: [3, 6] }, tone: { good: [3, 4, 6], bad: [5] } }, 1)
      yield draw('That species 5 was already there in minute 1 does not matter for this question. It lies outside.', { span: { question: [3, 6] }, tone: { bad: [1] } }, 1)
      yield draw('So answers cannot be subtracted: 4 species came up to minute 6, and 2 before minute 3, but 4 − 2 is not 3.', { span: { question: [3, 6] }, tone: { gone: range(0, 3) } }, 1)
      yield draw('Asked for are all answers, in the order of the questions. In which order you work them out is up to you.', {}, 4)
    },
  },
  cases: [
    { name: 'One minute, one question', in: { birds: [6], ranges: [[0, 0]] } },
    { name: 'Always the same species', in: { birds: [2, 2, 2, 2, 2], ranges: [[0, 4], [1, 3], [2, 2]] } },
    { name: 'Every species once', in: { birds: [5, 1, 4, 2, 3], ranges: [[0, 4], [1, 2], [3, 4]] } },
    { name: 'Two species taking turns', in: { birds: [7, 1, 7, 1, 7, 1], ranges: [[0, 5], [1, 4], [3, 3], [4, 5]] } },
    { name: 'The same question twice', in: { birds: [1, 2, 1, 3], ranges: [[1, 3], [0, 2], [1, 3]] } },
    { name: 'Questions from the end to the front', in: { birds: [1, 1, 2, 3, 2, 1], ranges: [[5, 5], [4, 5], [3, 4], [1, 2], [0, 1]] } },
    { name: 'The first minute comes back at the end', in: { birds: [9, 1, 2, 3, 9], ranges: [[0, 4], [1, 4], [0, 3], [1, 3]] } },
    { name: 'Largest species number', in: { birds: [100000, 1, 100000, 99999], ranges: [[0, 3], [0, 2]] } },
  ],
  large: [1000, 100000],
  random(r, size) {
    const n = size ?? r.int(1, 8), top = size === undefined ? r.pick([2, 4, 9]) : Math.min(100000, Math.max(3, Math.round(size / r.pick([1, 50]))))
    return { birds: r.ints(n, 1, top), ranges: r.list(size ?? r.int(1, 4), () => { const first = r.int(0, n - 1); return [first, r.int(first, n - 1)] }) }
  },
  worst(n) {
    let seed = 4711
    const minute = () => (seed = (seed * 48271) % 2147483647) % n
    return { birds: range(0, n).map((i) => 1 + ((i * 7919) % n)), ranges: range(0, n).map(() => { const a = minute(), b = minute(); return [Math.min(a, b), Math.max(a, b)] }) }
  },

  approaches: [
    {
      id: 'count-each-range',
      name: 'Collect the species for each question anew',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'q is the number of questions. Each one walks through its range, which can be the whole list, and puts every note into a set.',
      idea: ['For each question start with an empty set and walk from the first minute to the last one. The set takes every species once only. Its size in the end is the answer.'],
      right: 'A set holds nothing twice, so after the walk it contains exactly the species that came in these minutes, each of them once. Nothing is carried over from other questions.',
      use: 'For a few questions, or if all ranges are short. If questions come in one at a time and there are not many of them, nothing more is needed.',
      views: { birds: { type: 'row', label: 'birds' }, seen: { type: 'set', label: 'species of this question' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ birds, ranges }) {
        const answer = ranges.map(() => null)
        yield { at: 'begin', say: `Looked for: the number of different species in a range. ${ranges.length === 1 ? 'There is one question.' : `Take the ${ranges.length} questions as they came.`}`, vars: {}, birds: { cells: birds }, seen: { cells: [] }, answer: { cells: answer } }
        for (const [q, [first, last]] of ranges.entries()) {
          const seen = new Set(), again = []
          for (let i = first; i <= last; i++) { if (seen.has(birds[i])) again.push(i); seen.add(birds[i]) }
          answer[q] = seen.size
          const n = last - first + 1
          yield { at: ['walk', 'size'], say: `${asked(ranges[q])}: ${n === 1 ? 'one note' : `walk through ${n} notes`}. ${again.length ? `${words([...new Set(again.map((i) => birds[i]))])} ${new Set(again.map((i) => birds[i])).size === 1 ? 'comes' : 'come'} more than once. ` : ''}The set holds ${seen.size}, that is the answer.`, vars: { first, last }, birds: { cells: birds, span: { question: [first, last] }, tone: { good: range(first, last + 1).filter((i) => !again.includes(i)), bad: again } }, seen: { cells: seen }, answer: { cells: answer, tone: { good: [q] } } }
        }
        const looked = ranges.reduce((sum, [a, b]) => sum + b - a + 1, 0)
        yield { at: 'end', say: `Together that was ${looked === 1 ? 'one look' : `${looked} looks`} at a list of ${birds.length === 1 ? 'one note' : `${birds.length} notes`}.`, vars: {}, birds: { cells: birds }, seen: { cells: [] }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def species_in_ranges(birds, ranges):
    answer = []                                  #@ begin
    for first, last in ranges:
        seen = set()
        for i in range(first, last + 1):         #@ walk
            seen.add(birds[i])                   #@ walk
        answer.append(len(seen))                 #@ size
    return answer                                #@ end
`,
        js: `
function speciesInRanges(birds, ranges) {
  const answer = [];                             //@ begin
  for (const [first, last] of ranges) {
    const seen = new Set();
    for (let i = first; i <= last; i++) {        //@ walk
      seen.add(birds[i]);                        //@ walk
    }
    answer.push(seen.size);                      //@ size
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] speciesInRanges(int[] birds, int[][] ranges) {
    int[] answer = new int[ranges.length];       //@ begin
    for (int q = 0; q < ranges.length; q++) {
      Set<Integer> seen = new HashSet<>();
      for (int i = ranges[q][0]; i <= ranges[q][1]; i++) {   //@ walk
        seen.add(birds[i]);                      //@ walk
      }
      answer[q] = seen.size();                   //@ size
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> speciesInRanges(const vector<int>& birds, const vector<vector<int>>& ranges) {
  vector<int> answer;                            //@ begin
  for (const vector<int>& r : ranges) {
    unordered_set<int> seen;
    for (int i = r[0]; i <= r[1]; i++) {         //@ walk
      seen.insert(birds[i]);                     //@ walk
    }
    answer.push_back(seen.size());               //@ size
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'move-a-window',
      name: 'Move one window, questions in blocks',
      time: 'O((n + q)√n)', space: 'O(n + q + u)',
      cost: 'Blocks of √n minutes, 316 for the longest list. Inside a block the left end moves at most 316 steps from question to question, and the right end once through the list. About 60 million steps, not 10 billion. The counters need u places, one for each species.',
      idea: [
        'Keep a **window**: all minutes from a left end to a right end, with a counter for each species in it and the number of species whose counter is not 0. Taking in a minute at either end, or dropping one, changes a single counter. So the next answer costs only as many steps as the two ends have to move.',
        'Now choose an order in which they move little. Cut the minutes into blocks of about √n. Take the questions by the block of their first minute, and within a block by their last minute. This is known as Mo’s order.',
      ],
      right: 'The window holds exactly the minutes between its ends, and a species is counted as long as its counter is above 0. So when both ends have arrived, the number is the answer, whatever way they came. The order changes only how far they move: the right end goes up within a block and starts over for each of the √n blocks, and the left end never leaves the block while questions of it are answered.',
      use: 'When a value for a range can be kept up to date at both ends, but the values of two parts cannot be joined: different values, equal pairs, the most frequent count.',
      views: { birds: { type: 'row', label: 'birds' }, times: { type: 'map', label: 'how often each species is in the window' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ birds, ranges }) {
        const block = Math.max(1, Math.floor(Math.sqrt(birds.length))), blockOf = (q) => Math.floor(ranges[q][0] / block)
        const order = range(0, ranges.length).sort((a, b) => blockOf(a) - blockOf(b) || ranges[a][1] - ranges[b][1])
        const times = new Map(), answer = ranges.map(() => null)
        let left = 0, right = -1, count = 0, moved = 0
        const draw = (tone = {}) => ({ birds: { cells: birds, span: right >= left ? { window: [left, right] } : {}, tone }, times: { pairs: [...times].filter(([, n]) => n) } })
        yield { at: 'order', say: 'Looked for: the species inside a window. If an end moves by one minute, only one counter changes. So take the questions in an order that moves the ends little.', vars: {}, ...draw(), answer: { cells: answer } }
        yield { at: 'order', say: `Blocks of ${block === 1 ? 'one minute' : `${block} minutes`}. Taken by block, then by last minute, the questions come in the order ${words(order.map((q) => ranges[q].join(' to ')))}.`, vars: { block }, ...draw(), answer: { cells: answer } }
        function* add(i, end) {
          const x = birds[i], before = times.get(x) ?? 0
          moved++
          times.set(x, before + 1)
          if (!before) count++
          yield { at: ['grow', 'add'], say: `The ${end} end takes in minute ${i} with species ${x}. ${before ? `It is there already, so still ${count}.` : `That is a new one, ${kinds(count)} now.`}`, vars: { left, right, count }, ...draw({ now: [i] }) }
        }
        function* drop(i, end) {
          const x = birds[i], after = times.get(x) - 1
          moved++
          times.set(x, after)
          if (!after) count--
          yield { at: ['shrink', 'drop'], say: `The ${end} end lets go of minute ${i} with species ${x}. ${after ? `${x} is still there ${after === 1 ? 'once' : after === 2 ? 'twice' : `${after} times`}, so still ${count}.` : `It was the last ${x}, so ${count} ${count === 1 ? 'is' : 'are'} left.`}`, vars: { left, right, count }, ...draw({ bad: [i] }) }
        }
        for (const q of order) {
          const [first, last] = ranges[q]
          while (left > first) { left--; yield* add(left, 'left') }
          while (right < last) { right++; yield* add(right, 'right') }
          while (left < first) { left++; yield* drop(left - 1, 'left') }
          while (right > last) { right--; yield* drop(right + 1, 'right') }
          answer[q] = count
          yield { at: 'answer', say: `The window has arrived at ${first === last ? `minute ${first}` : `minutes ${first} to ${last}`}. The answer to question ${q + 1} is ${count}.`, vars: { left, right, count }, ...draw({ good: range(first, last + 1) }), answer: { cells: answer, tone: { good: [q] } } }
        }
        let a = 0, b = -1, plain = 0
        for (const [first, last] of ranges) { plain += Math.abs(first - a) + Math.abs(last - b); a = first; b = last }
        yield { at: 'end', say: `The ends moved ${moved} ${moved === 1 ? 'step' : 'steps'} in all. ${plain > moved ? `In the order in which the questions came, it would have been ${plain}. For long lists the difference is huge.` : 'With so few questions their own order is no worse. For long lists it is.'}`, vars: {}, birds: { cells: birds }, times: { pairs: [] }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def species_in_ranges(birds, ranges):
    block = max(1, int(len(birds) ** 0.5))       #@ order
    order = sorted(range(len(ranges)),
                   key=lambda q: (ranges[q][0] // block, ranges[q][1]))   #@ order
    times = [0] * (max(birds) + 1)
    answer = [0] * len(ranges)
    left, right, count = 0, -1, 0

    def add(i):
        nonlocal count
        count += times[birds[i]] == 0            #@ add
        times[birds[i]] += 1                     #@ add

    def drop(i):
        nonlocal count
        times[birds[i]] -= 1                     #@ drop
        count -= times[birds[i]] == 0            #@ drop

    for q in order:
        first, last = ranges[q]
        while left > first:                      #@ grow
            left -= 1
            add(left)
        while right < last:                      #@ grow
            right += 1
            add(right)
        while left < first:                      #@ shrink
            drop(left)
            left += 1
        while right > last:                      #@ shrink
            drop(right)
            right -= 1
        answer[q] = count                        #@ answer
    return answer                                #@ end
`,
        js: `
function speciesInRanges(birds, ranges) {
  const block = Math.max(1, Math.floor(Math.sqrt(birds.length)));   //@ order
  const blockOf = (q) => Math.floor(ranges[q][0] / block);
  const order = ranges.map((_, q) => q);
  order.sort((a, b) => blockOf(a) - blockOf(b) || ranges[a][1] - ranges[b][1]);   //@ order
  let largest = 0;
  for (const x of birds) if (x > largest) largest = x;
  const times = Array(largest + 1).fill(0), answer = Array(ranges.length).fill(0);
  let left = 0, right = -1, count = 0;

  function add(i) {
    if (times[birds[i]]++ === 0) count++;        //@ add
  }
  function drop(i) {
    if (--times[birds[i]] === 0) count--;        //@ drop
  }

  for (const q of order) {
    const [first, last] = ranges[q];
    while (left > first) add(--left);            //@ grow
    while (right < last) add(++right);           //@ grow
    while (left < first) drop(left++);           //@ shrink
    while (right > last) drop(right--);          //@ shrink
    answer[q] = count;                           //@ answer
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] birds, times;
  static int count;

  static int[] speciesInRanges(int[] list, int[][] ranges) {
    birds = list;
    times = new int[Arrays.stream(list).max().getAsInt() + 1];
    count = 0;
    int block = Math.max(1, (int) Math.sqrt(list.length));   //@ order
    Integer[] order = new Integer[ranges.length];
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(order, Comparator.<Integer>comparingInt(q -> ranges[q][0] / block)   //@ order
        .thenComparingInt(q -> ranges[q][1]));   //@ order
    int[] answer = new int[ranges.length];
    int left = 0, right = -1;
    for (int q : order) {
      int first = ranges[q][0], last = ranges[q][1];
      while (left > first) add(--left);          //@ grow
      while (right < last) add(++right);         //@ grow
      while (left < first) drop(left++);         //@ shrink
      while (right > last) drop(right--);        //@ shrink
      answer[q] = count;                         //@ answer
    }
    return answer;                               //@ end
  }

  static void add(int i) {
    if (times[birds[i]]++ == 0) count++;         //@ add
  }

  static void drop(int i) {
    if (--times[birds[i]] == 0) count--;         //@ drop
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <numeric>
#include <vector>
using namespace std;

vector<int> speciesInRanges(const vector<int>& birds, const vector<vector<int>>& ranges) {
  int block = max(1, (int)sqrt(birds.size()));   //@ order
  vector<int> order(ranges.size()), answer(ranges.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) {   //@ order
    int x = ranges[a][0] / block, y = ranges[b][0] / block;
    return x != y ? x < y : ranges[a][1] < ranges[b][1];   //@ order
  });
  vector<int> times(*max_element(birds.begin(), birds.end()) + 1);
  int left = 0, right = -1, count = 0;
  auto add = [&](int i) { if (times[birds[i]]++ == 0) count++; };    //@ add
  auto drop = [&](int i) { if (--times[birds[i]] == 0) count--; };   //@ drop
  for (int q : order) {
    int first = ranges[q][0], last = ranges[q][1];
    while (left > first) add(--left);            //@ grow
    while (right < last) add(++right);           //@ grow
    while (left < first) drop(left++);           //@ shrink
    while (right > last) drop(right--);          //@ shrink
    answer[q] = count;                           //@ answer
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'mark-the-last-place',
      name: 'Mark only the last place of each species',
      time: 'O((n + q) log n)', space: 'O(n + q)',
      cost: 'Every minute sets one mark and takes at most one away, every question reads one sum. With a Fenwick tree each of these is at most 17 steps.',
      idea: [
        'Walk through the minutes once and answer each question when the walk reaches its last minute. For every species keep one mark only, at the minute in which it came last. If it comes again, the mark moves there.',
        'At that moment the answer is the number of marks from `first` on. All marks together are as many as species have come so far. Take away those before `first`. To count these quickly, keep the marks in a **Fenwick tree**: a list in which each place holds the sum of a block of marks, so that a few blocks give the sum up to any place.',
      ],
      right: 'Let the walk stand at minute `last`. A species was there between `first` and `last` exactly when its latest minute is not before `first`. So each species of the range has one mark in it, and a species that is not in the range has its mark further left. Counting marks is counting species, and none is counted twice.',
      use: 'The fastest way when the questions can be sorted by their end. The same marks answer other questions about first or last occurrences.',
      views: { table: { type: 'grid', label: 'minute, species, mark, sums over blocks' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ birds, ranges }) {
        const n = birds.length, marks = Array(n).fill(0), tree = Array(n + 1).fill(0), latest = new Map(), answer = ranges.map(() => null)
        const table = (tone = {}) => ({ table: { rows: [birds, marks, tree.slice(1)], top: range(0, n), left: ['species', 'mark', 'block'], tone } })
        const put = (i, by) => { for (let p = i + 1; p <= n; p += p & -p) tree[p] += by; marks[i] += by }
        yield { at: 'group', say: 'Looked for: a way to count a species once, however often it came. Give it one mark only, at the minute in which it came last.', vars: {}, ...table(), answer: { cells: answer } }
        yield { at: 'group', say: `Put the questions in order of their last minute: ${words([...ranges].sort((a, b) => a[1] - b[1]).map((r) => r.join(' to ')))}. No mark is set yet.`, vars: {}, ...table(), answer: { cells: answer } }
        for (let i = 0; i < n; i++) {
          const x = birds[i], old = latest.get(x)
          if (old !== undefined) put(old, -1)
          put(i, 1)
          latest.set(x, i)
          yield { at: old === undefined ? 'mark' : ['move', 'mark'], say: old === undefined ? `Minute ${i}: species ${x} comes for the first time. It gets a mark here.` : `Minute ${i}: species ${x} was last here in minute ${old}. Its mark moves from there to minute ${i}.`, vars: { i, species: latest.size }, ...table({ now: [[0, i]], good: [[1, i]], bad: old === undefined ? [] : [[1, old]] }) }
          for (const [q, [first, last]] of ranges.entries()) {
            if (last !== i) continue
            let before = 0
            const read = []
            for (let p = first; p > 0; p -= p & -p) { before += tree[p]; read.push(p - 1) }
            answer[q] = latest.size - before
            yield { at: 'answer', say: first ? `${asked(ranges[q])}: ${latest.size === 1 ? '1 mark is' : `${latest.size} marks are`} set, ${before} of them before minute ${first}. ${latest.size} − ${before} = ${answer[q]}.` : `${asked(ranges[q])}: nothing lies before minute 0, so all ${latest.size === 1 ? 'marks count, that is 1' : `${latest.size} marks count`}.`, vars: { i, species: latest.size, before }, ...table({ pair: read.map((p) => [2, p]), good: range(first, i + 1).filter((m) => marks[m]).map((m) => [1, m]) }), answer: { cells: answer, tone: { good: [q] } } }
          }
        }
        yield { at: 'end', say: 'The walk is over, and every question was answered at its last minute.', vars: {}, ...table(), answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def species_in_ranges(birds, ranges):
    n = len(birds)
    ending = [[] for _ in birds]
    for q, (first, last) in enumerate(ranges):
        ending[last].append(q)                   #@ group
    tree, latest = [0] * (n + 1), {}
    answer = [0] * len(ranges)

    def put(i, by):
        p = i + 1
        while p <= n:
            tree[p] += by
            p += p & -p

    for i, x in enumerate(birds):
        if x in latest:                          #@ move
            put(latest[x], -1)                   #@ move
        put(i, 1)                                #@ mark
        latest[x] = i                            #@ mark
        for q in ending[i]:
            before, p = 0, ranges[q][0]          #@ answer
            while p > 0:
                before += tree[p]                #@ answer
                p -= p & -p
            answer[q] = len(latest) - before     #@ answer
    return answer                                #@ end
`,
        js: `
function speciesInRanges(birds, ranges) {
  const n = birds.length, ending = birds.map(() => []);
  ranges.forEach(([, last], q) => ending[last].push(q));   //@ group
  const tree = Array(n + 1).fill(0), latest = new Map();
  const answer = Array(ranges.length).fill(0);

  function put(i, by) {
    for (let p = i + 1; p <= n; p += p & -p) tree[p] += by;
  }

  for (let i = 0; i < n; i++) {
    if (latest.has(birds[i])) put(latest.get(birds[i]), -1);   //@ move
    put(i, 1);                                   //@ mark
    latest.set(birds[i], i);                     //@ mark
    for (const q of ending[i]) {
      let before = 0;
      for (let p = ranges[q][0]; p > 0; p -= p & -p) before += tree[p];   //@ answer
      answer[q] = latest.size - before;          //@ answer
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] speciesInRanges(int[] birds, int[][] ranges) {
    int n = birds.length;
    List<List<Integer>> ending = new ArrayList<>();
    for (int i = 0; i < n; i++) ending.add(new ArrayList<>());
    for (int q = 0; q < ranges.length; q++) {
      ending.get(ranges[q][1]).add(q);           //@ group
    }
    int[] tree = new int[n + 1], answer = new int[ranges.length];
    Map<Integer, Integer> latest = new HashMap<>();
    for (int i = 0; i < n; i++) {
      Integer old = latest.put(birds[i], i);     //@ mark
      if (old != null) put(tree, old, -1);       //@ move
      put(tree, i, 1);                           //@ mark
      for (int q : ending.get(i)) {
        int before = 0;
        for (int p = ranges[q][0]; p > 0; p -= p & -p) before += tree[p];   //@ answer
        answer[q] = latest.size() - before;      //@ answer
      }
    }
    return answer;                               //@ end
  }

  static void put(int[] tree, int i, int by) {
    for (int p = i + 1; p < tree.length; p += p & -p) tree[p] += by;
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> speciesInRanges(const vector<int>& birds, const vector<vector<int>>& ranges) {
  int n = birds.size();
  vector<vector<int>> ending(n);
  for (int q = 0; q < (int)ranges.size(); q++) {
    ending[ranges[q][1]].push_back(q);           //@ group
  }
  vector<int> tree(n + 1), answer(ranges.size());
  unordered_map<int, int> latest;
  auto put = [&](int i, int by) {
    for (int p = i + 1; p <= n; p += p & -p) tree[p] += by;
  };
  for (int i = 0; i < n; i++) {
    auto old = latest.find(birds[i]);
    if (old != latest.end()) put(old->second, -1);   //@ move
    put(i, 1);                                   //@ mark
    latest[birds[i]] = i;                        //@ mark
    for (int q : ending[i]) {
      int before = 0;
      for (int p = ranges[q][0]; p > 0; p -= p & -p) before += tree[p];   //@ answer
      answer[q] = (int)latest.size() - before;   //@ answer
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Subtracts the species before the range from those up to its end',
      js: `
function speciesInRanges(birds, ranges) {
  const seen = new Set(), upTo = [0];
  for (const x of birds) { seen.add(x); upTo.push(seen.size); }
  return ranges.map(([first, last]) => upTo[last + 1] - upTo[first]);
}
`,
    },
    {
      name: 'Counts how often the species changes',
      js: `
function speciesInRanges(birds, ranges) {
  const changes = [0];
  for (let i = 1; i < birds.length; i++) changes.push(changes[i - 1] + (birds[i] !== birds[i - 1] ? 1 : 0));
  return ranges.map(([first, last]) => 1 + changes[last] - changes[first]);
}
`,
    },
    {
      name: 'Leaves out the last minute',
      js: `
function speciesInRanges(birds, ranges) {
  return ranges.map(([first, last]) => {
    const seen = new Set();
    for (let i = first; i < last; i++) seen.add(birds[i]);
    return Math.max(1, seen.size);
  });
}
`,
    },
    {
      name: 'Returns the answers in the order of the sorted questions',
      js: `
function speciesInRanges(birds, ranges) {
  const sorted = [...ranges].sort((a, b) => a[1] - b[1]);
  return sorted.map(([first, last]) => {
    const seen = new Set();
    for (let i = first; i <= last; i++) seen.add(birds[i]);
    return seen.size;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Subtracting as if they were sums', text: 'For sums, the part up to the end minus the part before the start is right. Different species do not add up: one that came before the range and again inside it is taken away, although it belongs to the answer.', wrong: 'Subtracts the species before the range from those up to its end', shows: { birds: [1, 1], ranges: [[1, 1]] } },
    { title: 'Forgetting whose answer it is', text: 'Once the questions are sorted, their order is lost. Sort the numbers of the questions, or carry the number along, and write each answer at `answer[q]`.', wrong: 'Returns the answers in the order of the sorted questions', shows: { birds: [1, 2, 3], ranges: [[0, 2], [0, 0]] } },
    { title: 'Counting changes', text: 'Species 7, 1, 7 change twice, which would make three. That works only if equal species stand side by side.', wrong: 'Counts how often the species changes', shows: { birds: [7, 1, 7], ranges: [[0, 2]] } },
    { title: 'Shrinking the window before it has grown', text: 'If the window is at minutes 0 to 2 and the next question is 5 to 8, the left end would run past the right one, and counters get negative. Let both ends grow first, then shrink.' },
    { title: 'Leaving the old mark where it is', text: 'With a mark at every minute, a species that came three times counts three times. When it comes again, its earlier mark has to go before the new one is set.' },
  ],
  questions: [
    { q: 'What does it mean to answer questions offline?', a: 'All questions are known before the first answer is due. Then they can be sorted, and the work for one can be used for the next. Online means that each answer has to be given before the next question is known.' },
    { q: 'Why are the blocks √n long?', a: 'Longer blocks make the left end move more within them, shorter ones make more blocks, and the right end starts over in each. With a length of √n both parts cost about n · √n. If there are far fewer questions than minutes, longer blocks are better.' },
    { q: 'What if the questions come one at a time?', a: 'Then the order cannot be chosen. Keep a version of the tree for every last minute, sharing all parts that do not change. Such a tree with versions answers each question in log n steps, for more memory.' },
    { q: 'Can the notes change in between?', a: 'Not with these solutions. With changes, every minute can store when its species came before. Then a species counts in the range exactly where this earlier minute lies before `first`, and a structure for two conditions at once is needed.' },
    { q: 'Which of the two fast ways should I learn first?', a: 'The window, if you want one tool for many questions about ranges: only the two small functions for adding and dropping change. The marks are faster and shorter, but they fit this question in particular.' },
  ],
}
