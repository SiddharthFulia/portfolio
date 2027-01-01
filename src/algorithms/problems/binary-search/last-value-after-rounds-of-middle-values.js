const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const middleOf = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c))
const odd = (n) => n - 1 + (n % 2)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

// all rounds, one below the other, each at its old places. Who has left is null
function rounds(row) {
  const n = row.length, all = [row]
  for (const r of range(1, (n >> 1) + 1)) all.push(row.map((_, i) => (i < r || i >= n - r ? null : middleOf(all[r - 1][i - 1], all[r - 1][i], all[r - 1][i + 1]))))
  return all
}
// the picture: the first line has the numbers, the ones below the rounds as far as they are known
function board(slates, known, tone = {}) {
  const n = slates.length, high = n >> 1, rows = range(0, high + 1).map((r) => range(0, n).map((i) => (i < r || i >= n - r ? '' : known[r]?.[i] ?? '')))
  const gone = range(0, high + 1).flatMap((r) => range(0, n).filter((i) => i < r || i >= n - r).map((i) => [r, i]))
  return { rows, left: rows.map((_, r) => (r ? `${r}` : 'start')), tone: { gone, ...tone } }
}
// for a guess: who has at least that much, in every round
const marks = (slates, guess) => rounds(slates.map((v) => (v >= guess ? 1 : 0)))
const shown = (slates, guess, upTo) => marks(slates, guess).slice(0, upTo + 1).map((row, r) => row.map((v, i) => (r ? (v === null ? null : v ? '●' : '○') : slates[i])))
const yesCells = (slates, guess, upTo) => marks(slates, guess).slice(0, upTo + 1).flatMap((row, r) => row.flatMap((v, i) => (v ? [[r, i]] : [])))
// the pair that decides: [its first place, its distance from the middle], or null
function decides(slates, guess) {
  const m = slates.length >> 1, yes = (i) => slates[i] >= guess
  for (const d of range(0, m)) for (const i of [m - d - 1, m + d]) if (yes(i) === yes(i + 1)) return { i, d, yes: yes(i) }
  return null
}
// where the mark of this pair has got to after r rounds, towards the middle
function pillar(slates, { i }, upTo) {
  const n = slates.length, m = n >> 1
  return range(0, upTo + 1).flatMap((r) => (i < m ? range(Math.max(i, r), Math.min(i + 1 + r, m) + 1) : range(Math.max(i - r, m), Math.min(i + 1, n - 1 - r) + 1)).map((c) => [r, c]))
}

export default {
  rank: 8026,
  title: 'Last value after rounds of middle values',
  known: ['median filter', 'binary search on the answer'],
  also: ['repeated median of three', 'median of three pyramid', 'threshold trick for medians', 'majority cellular automaton'],
  level: 'very hard',
  sections: ['arrays'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'maths'],
  topics: ['searching', 'sorting'],
  about: 'Children in a row write down the middle one of three numbers again and again, and the ends leave. Which number does the last child have?',

  task: [
    'Children stand in a row, an odd number of them, and each has a number on a slate. `slates` lists these numbers from left to right.',
    'Then the teacher claps. All children look at the same time at their own number and at those of both neighbours, and write down the middle one of the three. After 9, 2, 6 for example the child with the 2 writes a 6. The two children at the ends have a neighbour on one side only, so they sit down.',
    'This goes on, clap after clap, until one child is left. Return the number on that slate. If there is only one child from the beginning, its number stays as it is.',
  ],
  call: {
    name: 'lastValue',
    takes: { slates: { type: 'int[]', label: 'Numbers on the slates', min: 1, max: 1000000000, least: 1, upTo: 199999, most: 7 } },
    gives: 'int',
    valid: ({ slates }) => (slates.length % 2 ? undefined : 'The row needs an odd number of children, so that one is left in the end.'),
  },
  examples: [
    { in: { slates: [4, 1, 8, 5, 7, 6, 2] }, out: 6, why: 'After the first clap 4, 5, 7, 6, 6 are left, after the second 5, 6, 6, after the third 6. The middle of all seven numbers would be 5.' },
    { in: { slates: [9, 2, 6] }, out: 6, why: 'One clap, and the child in the middle writes down the middle one of 9, 2 and 6.' },
    { in: { slates: [12] }, out: 12, why: 'Nobody has to clap, and the number stays as it is.' },
  ],
  limits: [
    { is: '1 to 199,999 children, always an odd number', so: 'Playing all claps means 10 billion middle values. There has to be a way to see the end without the rounds in between.' },
    { is: 'Numbers from 1 to 1,000,000,000, equal ones are allowed', so: 'Not every possible number can be tried. But the answer is always one of those on the slates.' },
  ],
  hints: [
    'Do not ask for the number, ask whether it is at least 6. Then a slate only says yes or no, and the middle one of three is what two of them say.',
    'What happens to two neighbours who say the same? And what happens to a row in which yes and no take turns?',
    'So look for the two equal neighbours closest to the middle of the row. Why do they decide, and what if there are some at the same distance on both sides?',
  ],
  asks: {
    views: { row: { type: 'grid', label: 'the row after each clap', look: 'map' } },
    *steps({ slates }) {
      const all = rounds(slates)
      yield { say: 'Seven children with numbers on their slates.', row: board(slates, all.slice(0, 1)) }
      yield { say: 'At the clap each child looks at three slates. Of 4, 1 and 8 the middle one by size is 4, not the 1 between them.', row: board(slates, [slates, [null, 4]], { now: [[0, 0], [0, 1], [0, 2]], good: [[1, 1]] }) }
      yield { say: 'All write at the same time. For 1, 8 and 5 the old 1 counts, not the 4 that has just been written.', row: board(slates, [slates, [null, 4, 5]], { now: [[0, 1], [0, 2], [0, 3]], good: [[1, 2]], bad: [[1, 1]] }) }
      yield { say: 'The children at both ends have only one neighbour. They sit down, and five are left.', row: board(slates, all.slice(0, 2)) }
      yield { say: 'After the second clap there are three, after the third there is one. Its slate says 6, and that is the answer.', row: board(slates, all, { good: [[3, 3]] }) }
    },
  },
  hidden: [
    { name: 'A single child', in: { slates: [35] }, breaks: 'Clapping at least once. Nobody has two neighbours here, and the number stays.' },
    { name: 'Three children', in: { slates: [3, 8, 5] }, breaks: 'Keeping what stands in the middle of the row. The middle one by size is the 5 at the end.', catches: ['Lets the middle child decide when all take turns', 'Looks for the pair only on the left'] },
    { name: 'Two large ones side by side', in: { slates: [2, 5, 9, 8, 3] }, breaks: 'Sorting the row and taking the middle one. That is 5, but 9 and 8 stand together and never let a smaller number in.', catches: ['Takes the middle one of the whole row', 'Looks for the pair only on the left'] },
    { name: 'The pair is on the right', in: { slates: [3, 7, 2, 8, 8] }, breaks: 'Looking for two alike on one side only. The two eights are the ones that decide here.', catches: ['Looks for the pair only on the left', 'Writes while others still read'] },
    { name: 'High and low in turn', in: { slates: [9, 1, 8, 2, 7, 3, 6] }, breaks: 'Having no answer when no two neighbours agree. After three claps it is the turn of the high ones again.', catches: ['Lets the middle child decide when all take turns', 'Says no when all take turns', 'Takes the middle three only'] },
    { name: 'Low and high in turn', in: { slates: [2, 9, 3, 8, 4, 7, 5] }, breaks: 'Letting the child in the middle decide when all take turns. Its mark changes three times, and then it is low.', catches: ['Lets the middle child decide when all take turns', 'Takes the middle three only'] },
    { name: 'Reading and writing at once', in: { slates: [5, 1, 9, 2, 2] }, breaks: 'Writing into the row while the next child still has to read it. The 5 would then walk to the right.', catches: ['Writes while others still read', 'Looks for the pair only on the left'] },
    { name: 'Already sorted', in: { slates: [10, 20, 30, 40, 50, 60, 70] }, breaks: 'Shifting everything by one place at each clap. In a sorted row nobody writes anything new.', catches: ['Looks for the pair only on the left'] },
    { name: 'All numbers alike', in: { slates: [6, 6, 6, 6, 6] }, breaks: 'A search that expects different numbers.' },
    { name: 'Largest size, by chance', size: 199999, make: (r, n) => ({ slates: r.ints(odd(n), 1, 1000000000) }), breaks: 'Playing all claps. The first ones are long, and there are 99,999 of them.', catches: ['round-after-round', 'Takes the middle one of the whole row'] },
    { name: 'Largest size, high and low come closer', size: 199999, make: 'worst', breaks: 'Playing all claps. The two that agree stand far out for most guesses, so a check has to look a long way.', catches: ['round-after-round'] },
    { name: 'Largest size, all take turns', size: 199999, make: (r, n) => ({ slates: range(0, odd(n)).map((i) => (i % 2 ? 1 : 1000000000)) }), want: () => 1000000000, breaks: 'Forgetting the row without any two alike. All change 99,999 times, and then the last child has what the first one began with.', catches: ['round-after-round'] },
    { name: 'Largest size, one pair at the very end', size: 199999, make: (r, n) => ({ slates: range(0, odd(n)).map((i) => (i % 2 || i === odd(n) - 1 ? 1 : 1000000000)) }), want: () => 1, breaks: 'Giving up the search one place too early. The only two alike stand at the right end, and they reach the middle just in time.', catches: ['round-after-round', 'Looks for the pair only on the left'] },
    { name: 'Largest size, sorted', size: 199999, make: (r, n) => ({ slates: range(0, odd(n)).map((i) => 5000 * i + 1) }), want: ({ slates }) => slates[slates.length >> 1], breaks: 'Playing all claps although nothing ever changes. It still takes 10 billion middle values.', catches: ['round-after-round', 'Looks for the pair only on the left'] },
  ],
  random(r, n) {
    if (n > 8) return { slates: r.ints(odd(n), 1, 1000000000) }
    return { slates: r.ints(n ? odd(n) : 2 * r.int(0, 3) + 1, 1, r.pick([3, 9, 20])) }
  },
  // high and low in turn, and the further from the middle the closer they come: for most guesses the pair that decides is far out
  worst(n) { const size = odd(n), m = size >> 1; return { slates: range(0, size).map((i) => { const d = Math.abs(i - m); return (size - i) % 2 ? 1000000000 - d * 2000 : 1 + d * 2000 }) } },

  approaches: [
    {
      id: 'round-after-round',
      name: 'Play one clap after the other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The row loses two children at each clap. With 199,999 of them there are 99,999 claps and about 10 billion middle values.',
      idea: [
        'Do just what the children do. Write a new row from the old one, in which each child has the middle one of three numbers and both ends are missing.',
        'Repeat that until the row has one number.',
      ],
      right: 'The new row is written beside the old one, so every child reads only numbers from before the clap. That is the rule of the game, step by step, and the number left is the answer by definition.',
      use: 'For rows of a few thousand, and to check a quicker way.',
      views: { row: { type: 'grid', label: 'the row after each clap', look: 'map' } },
      *steps({ slates }) {
        const n = slates.length, all = rounds(slates), last = all.length - 1
        yield { at: 'begin', say: n === 1 ? 'One child, so there is nothing to clap for.' : `${n} children. Each clap takes away two, so there ${last === 1 ? 'is one clap' : `are ${last} claps`}.`, vars: {}, row: board(slates, all.slice(0, 1)) }
        for (const r of range(1, last + 1)) {
          const before = all[r - 1], now = all[r], inside = range(r, n - r)
          if (r === 1) for (const i of inside.slice(0, 2)) yield { at: 'round', say: `Clap 1: of ${before[i - 1]}, ${before[i]} and ${before[i + 1]} the middle one is ${now[i]}.`, vars: {}, row: board(slates, [...all.slice(0, r), now.map((v, j) => (j <= i ? v : null))], { now: [i - 1, i, i + 1].map((j) => [r - 1, j]), good: [[r, i]] }) }
          const changed = inside.filter((i) => now[i] !== before[i])
          if (r > 1 || inside.length > 2) yield { at: 'round', say: `${r === 1 ? 'The others do the same' : `Clap ${r}`}. Now the row is ${inside.map((i) => now[i]).join(', ')}.${r > 1 && !changed.length ? ' Nobody had to write anything new.' : ''}`, vars: {}, row: board(slates, all.slice(0, r + 1), { now: inside.map((i) => [r, i]) }) }
        }
        yield { at: 'done', say: `One child is left, and its slate says ${all[last][n >> 1]}.`, vars: {}, row: board(slates, all, { good: [[last, n >> 1]] }) }
        return all[last][n >> 1]
      },
      code: {
        python: `
def last_value(slates):
    row = slates                                      #@ begin
    while len(row) > 1:
        row = [sorted(row[i - 1:i + 2])[1] for i in range(1, len(row) - 1)]   #@ round
    return row[0]                                     #@ done
`,
        js: `
function lastValue(slates) {
  let row = slates;                                   //@ begin
  while (row.length > 1) {
    const next = [];
    for (let i = 1; i < row.length - 1; i++) {
      const a = row[i - 1], b = row[i], c = row[i + 1];
      next.push(a < b ? (b < c ? b : a < c ? c : a) : (a < c ? a : b < c ? c : b));   //@ round
    }
    row = next;
  }
  return row[0];                                      //@ done
}
`,
        java: `
class Solution {
  static int lastValue(int[] slates) {
    int[] row = slates;                               //@ begin
    while (row.length > 1) {
      int[] next = new int[row.length - 2];
      for (int i = 1; i < row.length - 1; i++) {
        int a = row[i - 1], b = row[i], c = row[i + 1];
        next[i - 1] = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));   //@ round
      }
      row = next;
    }
    return row[0];                                    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lastValue(const vector<int>& slates) {
  vector<int> row = slates;                           //@ begin
  while (row.size() > 1) {
    vector<int> next;
    for (size_t i = 1; i + 1 < row.size(); i++) {
      int a = row[i - 1], b = row[i], c = row[i + 1];
      next.push_back(max(min(a, b), min(max(a, b), c)));   //@ round
    }
    row = next;
  }
  return row[0];                                      //@ done
}
`,
      },
    },
    {
      id: 'yes-and-no',
      name: 'Guess a number and look for the pair that decides',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. Then 18 guesses are enough for 199,999 numbers, and each looks at every slate twice at most.',
      idea: [
        'Guess a number and ask only whether the last child has at least that much. Then every slate says yes or no, and of three slates the middle one says what two of them say.',
        'Two neighbours who say the same support each other: each has two equal votes, so both stay as they are for good. Where yes and no take turns, everybody is outvoted and changes at each clap. So next to an equal pair one more child takes over its mark every time, like a pillar that gets wider.',
        'The pair closest to the middle of the row gets there first, and what it says is the answer for this guess. If no two neighbours agree, all just keep changing, and the last child ends with what the first child said at the start.',
        'Then halve over the sorted numbers: after a yes try a larger one, after a no a smaller one.',
      ],
      right: 'Between the closest pair and the middle yes and no take turns. After a clap the child next to the pair has the mark of the pair, as its two neighbours both had it. So the pair moves one place closer with every clap, and nothing else can come sooner. Could a pair on the other side at the same distance say the opposite? No: with marks in turn, two places equally far from the middle have the same one. And a higher guess never turns a no into a yes, so halving is allowed.',
      use: 'Whenever a question is about middle values or about the k-th largest. For a guess only yes and no are left, and that is often easy to follow.',
      views: { sorted: { type: 'row', label: 'values: the numbers in order' }, row: { type: 'grid', label: 'after each clap: ● yes, ○ no', look: 'map' } },
      *steps({ slates }) {
        const n = slates.length, m = n >> 1, values = [...slates].sort((a, b) => a - b)
        let lo = 0, hi = n - 1, round = 0
        const line = (more = {}) => ({ cells: values, at: { lo, hi }, span: lo < hi ? { open: [lo, hi] } : {}, tone: { gone: [...range(0, lo), ...range(hi + 1, n)] }, ...more })
        yield { at: 'sort', say: `The answer is one of the numbers on the slates. Put them in order to search among them.`, vars: { lo, hi }, sorted: line(), row: board(slates, [slates]) }
        while (lo < hi) {
          const middle = Math.floor((lo + hi + 1) / 2), guess = values[middle], pair = decides(slates, guess), ok = pair ? pair.yes : slates[0] >= guess, far = pair ? pair.d : m
          round++
          const draw = (upTo, tone = {}) => board(slates, shown(slates, guess, upTo), { good: yesCells(slates, guess, upTo), ...tone })
          yield { at: ['guess', 'look'], say: `Has the last child at least ${guess}? Mark every slate with ${guess} or more, then look from the middle outwards.`, vars: { lo, hi, guess }, sorted: line({ tone: { ...line().tone, now: [middle] }, at: { guess: middle } }), row: draw(0) }
          const both = pair ? `${slates[pair.i]} and ${slates[pair.i + 1]}` : ''
          if (pair) {
            yield { at: ['look', pair.i < m ? 'left' : 'right'], say: `${far ? `Next to the middle they differ. ${both} are the closest two that say the same` : `${both} say the same, and one of them stands in the middle`}: both ${pair.yes ? 'yes' : 'no'}.`, vars: { guess }, row: draw(0, { now: pillar(slates, pair, 0) }) }
            for (const r of range(1, far + 1)) yield { at: [], say: `After clap ${r} ${r === 1 ? 'the child next to them says the same as well' : 'the next one has joined them'}${r === far ? ', and that is the one in the middle' : ''}.`, vars: { guess }, row: draw(r, { now: pillar(slates, pair, r) }) }
          } else {
            yield { at: 'none', say: `No two neighbours say the same. So every child changes at each clap, and the one in the middle changes ${times(m)}.`, vars: { guess }, row: draw(m) }
          }
          if (ok) lo = middle; else hi = middle - 1
          yield { at: ok ? 'yes' : 'no', say: `${pair ? 'From then on it never changes' : 'In the end it says what the first child said'}: ${ok ? 'yes' : 'no'}. So the answer is ${ok ? `${guess} or more` : `less than ${guess}`}.`, vars: { lo, hi, guess }, sorted: line(), row: draw(m, { now: pair ? pillar(slates, pair, m) : [[0, 0], [m, m]] }) }
        }
        yield { at: 'done', say: `Only ${values[lo]} is left. That is the number of the last child.`, vars: { lo, hi }, sorted: line({ tone: { ...line().tone, good: [lo] } }), row: board(slates, rounds(slates), { good: [[m, m]] }) }
        return values[lo]
      },
      code: {
        python: `
def last_value(slates):
    values = sorted(slates)                           #@ sort
    lo, hi = 0, len(values) - 1                       #@ sort
    while lo < hi:
        middle = (lo + hi + 1) // 2                   #@ guess
        if is_at_least(slates, values[middle]):
            lo = middle                               #@ yes
        else:
            hi = middle - 1                           #@ no
    return values[lo]                                 #@ done

def is_at_least(slates, guess):
    m = len(slates) // 2
    for d in range(m):
        outer, inner = slates[m - d - 1] >= guess, slates[m - d] >= guess   #@ look
        if outer == inner:
            return outer                              #@ left
        inner, outer = slates[m + d] >= guess, slates[m + d + 1] >= guess
        if inner == outer:
            return outer                              #@ right
    return slates[0] >= guess                         #@ none
`,
        js: `
function lastValue(slates) {
  const values = [...slates].sort((a, b) => a - b);   //@ sort
  let lo = 0, hi = values.length - 1;                 //@ sort
  while (lo < hi) {
    const middle = Math.floor((lo + hi + 1) / 2);     //@ guess
    if (isAtLeast(slates, values[middle])) lo = middle;   //@ yes
    else hi = middle - 1;                             //@ no
  }
  return values[lo];                                  //@ done
}

function isAtLeast(slates, guess) {
  const m = slates.length >> 1;
  for (let d = 0; d < m; d++) {
    const outer = slates[m - d - 1] >= guess, inner = slates[m - d] >= guess;   //@ look
    if (outer === inner) return outer;                //@ left
    const inside = slates[m + d] >= guess, outside = slates[m + d + 1] >= guess;
    if (inside === outside) return outside;           //@ right
  }
  return slates[0] >= guess;                          //@ none
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int lastValue(int[] slates) {
    int[] values = slates.clone();
    Arrays.sort(values);                              //@ sort
    int lo = 0, hi = values.length - 1;               //@ sort
    while (lo < hi) {
      int middle = (lo + hi + 1) / 2;                 //@ guess
      if (isAtLeast(slates, values[middle])) lo = middle;   //@ yes
      else hi = middle - 1;                           //@ no
    }
    return values[lo];                                //@ done
  }

  static boolean isAtLeast(int[] slates, int guess) {
    int m = slates.length / 2;
    for (int d = 0; d < m; d++) {
      boolean outer = slates[m - d - 1] >= guess, inner = slates[m - d] >= guess;   //@ look
      if (outer == inner) return outer;               //@ left
      boolean inside = slates[m + d] >= guess, outside = slates[m + d + 1] >= guess;
      if (inside == outside) return outside;          //@ right
    }
    return slates[0] >= guess;                        //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool isAtLeast(const vector<int>& slates, int guess) {
  int m = slates.size() / 2;
  for (int d = 0; d < m; d++) {
    bool outer = slates[m - d - 1] >= guess, inner = slates[m - d] >= guess;   //@ look
    if (outer == inner) return outer;                 //@ left
    bool inside = slates[m + d] >= guess, outside = slates[m + d + 1] >= guess;
    if (inside == outside) return outside;            //@ right
  }
  return slates[0] >= guess;                          //@ none
}

int lastValue(const vector<int>& slates) {
  vector<int> values = slates;
  sort(values.begin(), values.end());                 //@ sort
  int lo = 0, hi = values.size() - 1;                 //@ sort
  while (lo < hi) {
    int middle = (lo + hi + 1) / 2;                   //@ guess
    if (isAtLeast(slates, values[middle])) lo = middle;   //@ yes
    else hi = middle - 1;                             //@ no
  }
  return values[lo];                                  //@ done
}
`,
      },
    },
    {
      id: 'push-into-bounds',
      name: 'Let the pairs push the value, from outside to inside',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk from both ends to the middle, with six comparisons of two numbers at each step. Nothing is sorted and nothing is guessed.',
      idea: [
        'Ask what a pair of neighbours says for all guesses at once. Take 7 and 6. For a guess up to 6 both say yes. For a guess above 7 both say no. Only in between they differ and decide nothing. So if this pair has the last word, the answer lies between 6 and 7.',
        'The last word belongs to the pair closest to the middle. So let the pairs speak from outside to inside: begin with the number of the first child, which counts if no pair says anything. Then push it into the bounds of each pair, and the later ones overrule the earlier ones.',
        'Two pairs stand at each distance. Together they ask for at least the larger one of their two lower bounds, and at most the smaller one of their two upper bounds.',
      ],
      right: 'For every guess the answer is what the innermost pair with two equal marks says, or the first child if there is none. Pushing a value up to a bound turns all guesses below this bound into yes, pushing it down turns all guesses above into no, and the others stay as they were. That is one pair speaking for all guesses at the same moment. As the innermost pairs come last, their word stands in the end, for each guess. Where two pairs at one distance contradict each other, an inner pair decides anyway.',
      use: 'When a yes-or-no check only compares with the guess. Then the whole search can often be replaced by bounds that are carried along.',
      views: { slates: { type: 'row', label: 'slates' }, bounds: { type: 'intervals', label: 'bounds of the pairs, the outermost on top' } },
      *steps({ slates }) {
        const n = slates.length, m = n >> 1, bars = []
        let value = slates[0]
        yield { at: 'begin', say: `If no two neighbours ever agreed, the last child would end with the number of the first one. So begin with ${value}.`, vars: { value }, slates: { cells: slates, tone: { now: [0] } }, bounds: { bars: [], at: { value } } }
        for (let d = m - 1; d >= 0; d--) {
          const l = m - d - 1, r = m + d, low = Math.max(Math.min(slates[l], slates[l + 1]), Math.min(slates[r], slates[r + 1])), high = Math.min(Math.max(slates[l], slates[l + 1]), Math.max(slates[r], slates[r + 1]))
          bars.push([Math.min(low, high), Math.max(low, high), low === high ? `${low}` : `${low} – ${high}`])
          const now = [bars.length - 1], gone = range(0, bars.length - 1)
          yield { at: 'bounds', say: `${slates[l]} and ${slates[l + 1]} ask for ${Math.min(slates[l], slates[l + 1])} to ${Math.max(slates[l], slates[l + 1])}, ${slates[r]} and ${slates[r + 1]} for ${Math.min(slates[r], slates[r + 1])} to ${Math.max(slates[r], slates[r + 1])}. ${low <= high ? (low === high ? `Together that leaves ${low}.` : `Together that is ${low} to ${high}.`) : 'That does not go together, so an inner pair will decide.'}`, vars: { value, low, high }, slates: { cells: slates, tone: { pair: [l, l + 1, r, r + 1] } }, bounds: { bars: [...bars], tone: { now, gone }, at: { value } } }
          const old = value
          value = Math.min(Math.max(value, low), high)
          yield { at: 'push', say: value > old ? `${old} is too low, so push it up to ${value}.` : value < old ? `${old} is too high, so push it down to ${value}.` : `${value} lies inside, so it stays.`, vars: { value, low, high }, bounds: { bars: [...bars], tone: { good: now, gone }, at: { value } } }
        }
        yield { at: 'done', say: n === 1 ? 'There are no neighbours at all, so that is the answer.' : `The innermost pairs had the last word. The last child has ${value}.`, vars: { value }, slates: { cells: slates, tone: {} }, bounds: { bars: [...bars], tone: {}, at: { value } } }
        return value
      },
      code: {
        python: `
def last_value(slates):
    m = len(slates) // 2
    value = slates[0]                                 #@ begin
    for d in range(m - 1, -1, -1):
        a, b = slates[m - d - 1], slates[m - d]
        c, e = slates[m + d], slates[m + d + 1]
        low = max(min(a, b), min(c, e))               #@ bounds
        high = min(max(a, b), max(c, e))              #@ bounds
        value = min(max(value, low), high)            #@ push
    return value                                      #@ done
`,
        js: `
function lastValue(slates) {
  const m = slates.length >> 1;
  let value = slates[0];                              //@ begin
  for (let d = m - 1; d >= 0; d--) {
    const a = slates[m - d - 1], b = slates[m - d];
    const c = slates[m + d], e = slates[m + d + 1];
    const low = Math.max(Math.min(a, b), Math.min(c, e));    //@ bounds
    const high = Math.min(Math.max(a, b), Math.max(c, e));   //@ bounds
    value = Math.min(Math.max(value, low), high);     //@ push
  }
  return value;                                       //@ done
}
`,
        java: `
class Solution {
  static int lastValue(int[] slates) {
    int m = slates.length / 2;
    int value = slates[0];                            //@ begin
    for (int d = m - 1; d >= 0; d--) {
      int a = slates[m - d - 1], b = slates[m - d];
      int c = slates[m + d], e = slates[m + d + 1];
      int low = Math.max(Math.min(a, b), Math.min(c, e));    //@ bounds
      int high = Math.min(Math.max(a, b), Math.max(c, e));   //@ bounds
      value = Math.min(Math.max(value, low), high);   //@ push
    }
    return value;                                     //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lastValue(const vector<int>& slates) {
  int m = slates.size() / 2;
  int value = slates[0];                              //@ begin
  for (int d = m - 1; d >= 0; d--) {
    int a = slates[m - d - 1], b = slates[m - d];
    int c = slates[m + d], e = slates[m + d + 1];
    int low = max(min(a, b), min(c, e));              //@ bounds
    int high = min(max(a, b), max(c, e));             //@ bounds
    value = min(max(value, low), high);               //@ push
  }
  return value;                                       //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the middle one of the whole row',
      js: `
function lastValue(slates) {
  return [...slates].sort((a, b) => a - b)[slates.length >> 1];
}
`,
    },
    {
      name: 'Takes the middle three only',
      js: `
function lastValue(slates) {
  const m = slates.length >> 1;
  return m ? slates.slice(m - 1, m + 2).sort((a, b) => a - b)[1] : slates[0];
}
`,
    },
    {
      name: 'Writes while others still read',
      js: `
function lastValue(slates) {
  const n = slates.length, row = [...slates];
  for (let r = 1; r <= Math.min(n >> 1, 2000); r++) {
    for (let i = r; i < n - r; i++) {
      const a = row[i - 1], b = row[i], c = row[i + 1];
      row[i] = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
    }
  }
  return row[n >> 1];
}
`,
    },
    {
      name: 'Looks for the pair only on the left',
      js: `
function lastValue(slates) {
  const m = slates.length >> 1, values = [...slates].sort((a, b) => a - b);
  const isAtLeast = (guess) => {
    for (let i = m - 1; i >= 0; i--) if ((slates[i] >= guess) === (slates[i + 1] >= guess)) return slates[i] >= guess;
    return slates[0] >= guess;
  };
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = Math.floor((lo + hi + 1) / 2);
    if (isAtLeast(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Lets the middle child decide when all take turns',
      js: `
function lastValue(slates) {
  const m = slates.length >> 1, values = [...slates].sort((a, b) => a - b);
  const isAtLeast = (guess) => {
    const yes = (i) => slates[i] >= guess;
    for (let d = 0; d < m; d++) {
      if (yes(m - d - 1) === yes(m - d)) return yes(m - d);
      if (yes(m + d) === yes(m + d + 1)) return yes(m + d);
    }
    return yes(m);
  };
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = Math.floor((lo + hi + 1) / 2);
    if (isAtLeast(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
    {
      name: 'Says no when all take turns',
      js: `
function lastValue(slates) {
  const m = slates.length >> 1, values = [...slates].sort((a, b) => a - b);
  const isAtLeast = (guess) => {
    const yes = (i) => slates[i] >= guess;
    for (let d = 0; d < m; d++) {
      if (yes(m - d - 1) === yes(m - d)) return yes(m - d);
      if (yes(m + d) === yes(m + d + 1)) return yes(m + d);
    }
    return false;
  };
  let lo = 0, hi = values.length - 1;
  while (lo < hi) {
    const middle = Math.floor((lo + hi + 1) / 2);
    if (isAtLeast(values[middle])) lo = middle;
    else hi = middle - 1;
  }
  return values[lo];
}
`,
    },
  ],
  mistakes: [
    { title: 'Thinking that the middle stays the middle', text: 'The middle one of middle values is not the middle one of everything. Two large neighbours near the centre are enough to keep all smaller numbers out, whatever stands further away.', wrong: 'Takes the middle one of the whole row', shows: { slates: [2, 9, 7, 1, 3] } },
    { title: 'Writing into the row that is still being read', text: 'All children look at the same moment. If one loop overwrites the row from left to right, the second child already sees what the first has just written. Write into a new row.', wrong: 'Writes while others still read', shows: { slates: [7, 3, 9, 1, 4] } },
    { title: 'Looking on one side only', text: 'The pair that decides can stand left or right of the middle. Go outwards on both sides at the same pace, otherwise a pair further away wins against a closer one.', wrong: 'Looks for the pair only on the left', shows: { slates: [6, 3, 8, 4, 1] } },
    { title: 'Forgetting how often the marks change', text: 'If no two neighbours agree, the child in the middle changes its mark at every clap. With an even number of claps it ends as it began, with an odd number it does not. The first child of the row always has the mark that comes out.', wrong: 'Lets the middle child decide when all take turns', shows: { slates: [2, 8, 5] } },
    { title: 'Having no case for a row without a pair', text: 'For some guesses the loop runs to both ends without finding two alike. Returning no there is right only when the row begins and ends with a no.', wrong: 'Says no when all take turns', shows: { slates: [8, 3, 6] } },
  ],
  questions: [
    { q: 'Why does the pair closest to the middle decide?', a: 'Its mark moves one place towards the middle with each clap. A pair further out starts later and finds the place taken. And once two neighbours in the middle agree, nobody can outvote them any more.' },
    { q: 'What if there is a pair on both sides at the same distance?', a: 'Then both say the same. Between them yes and no take turns, and with an odd number of places in between both ends of such a stretch have the same mark.' },
    { q: 'Why guess at all, when the third way needs no guess?', a: 'The guess is how you find out what happens: numbers are hard to follow, yes and no are not. Once it is clear that a pair gives a lower and an upper bound, the guesses can be left out.' },
    { q: 'Is this used for anything?', a: 'Taking the middle one of three neighbours is the smallest median filter. It removes single wrong values from a measurement or a picture and keeps sharp edges, and the reason is the same: two neighbours that agree stay as they are.' },
    { q: 'Would it work with the middle one of five?', a: 'The guess still works, a slate says yes or no. But then three neighbours in a row have to agree before they are safe, and other patterns than taking turns can go on for ever. So this shortcut is not enough there.' },
  ],
  related: ['stretch-with-the-largest-middle-value', 'the-middle-value-of-all-middle-values', 'state-after-a-billion-steps', 'middle-of-every-window'],
}
