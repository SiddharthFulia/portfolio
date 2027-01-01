const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const who = (goal, n) => (goal === n ? 'nobody' : `place ${goal}`)
const part = (a, b) => (b - a === 1 ? `place ${a}` : `places ${a} ${b - a === 2 ? 'and' : 'to'} ${b - 1}`)
// The notes that a row of heights would get
const notesOf = (row) => {
  const notes = Array(row.length).fill(-1), open = []
  row.forEach((h, i) => { while (open.length && row[open.at(-1)] < h) notes[open.pop()] = i; open.push(i) })
  return notes
}
const fits = (row, notes) => {
  const seen = new Set(row)
  return row.length === notes.length && seen.size === row.length && row.every((h) => Number.isInteger(h) && h > 0 && h <= row.length) && notesOf(row).every((x, i) => x === notes[i])
}

export default {
  rank: 10019,
  title: 'Row from its next larger places',
  also: ['restore permutation by next', 'permutation from next greater element', 'inverse next greater element'],
  level: 'hard',
  sections: ['graph-search'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['stack', 'monotonic stack', 'graph', 'breadth-first search'],
  topics: ['stacks', 'arrays'],
  about: 'Each pupil of a row noted where the first taller one on the right stands. Find heights that fit all the notes, or see that none do.',

  task: [
    'Some pupils stood side by side in a row, all of different height. Each one looked to the right and wrote down at which place the first taller one stands. The places are counted from 0. Who saw nobody taller wrote -1.',
    'Now only the `notes` are left. Give the pupils the heights 1 to n, each height once, so that every note is true. Return these heights from left to right.',
    'Often several rows fit, and you may return any of them. If somebody made a mistake and no row fits all the notes, return an empty list.',
  ],
  call: {
    name: 'rowFromNotes',
    takes: { notes: { type: 'int[]', label: 'Place of the first taller one', min: -1, max: 199999, least: 1, upTo: 200000, most: 8 } },
    gives: 'int[]',
    valid({ notes }) {
      const i = notes.findIndex((g, k) => g !== -1 && (g <= k || g >= notes.length))
      return i < 0 ? undefined : `The note at place ${i} has to be -1 or a place further to the right, at most ${notes.length - 1}.`
    },
  },
  examples: [
    { in: { notes: [3, 2, 3, -1, 5, -1, -1] }, out: [6, 4, 5, 7, 2, 3, 1], why: 'The pupil with 4 sees the 5 next door, the 5 and the 6 see the 7. Behind the 7 nobody is taller than it. The row 4, 2, 3, 7, 1, 6, 5 would fit as well.' },
    { in: { notes: [2, 3, -1, -1] }, out: [], why: 'The first pupil sees place 2, so the second one is smaller than the first, and place 2 is taller than both. Then the second pupil would have to note 2 as well, not 3.' },
    { in: { notes: [1, -1, -1, -1] }, out: [3, 4, 2, 1], why: 'From the second pupil on nobody sees a taller one, so there the heights fall. The first one is smaller than the second. With 2, 4, 3, 1 or 1, 4, 3, 2 the notes are true as well.' },
  ],
  limits: [
    { is: '1 to 200,000 pupils', so: 'Each note says something about all pupils between two places. Written down one by one that can be 20 billion comparisons.' },
    { is: 'A note is -1 or a place further right', so: 'That alone does not mean that the notes fit together. You have to find out.' },
  ],
  hints: [
    'What does a single note tell you? About the pupil it names, and about those who stand between.',
    'Several pupils can note the same place. What do you know about the heights of these pupils among themselves?',
    'Draw each note as an arrow from the pupil to the place. In notes that fit together, can two arrows ever cross? And if they do not, who can safely get the largest height that is left?',
  ],
  same: (got, want, { notes }) => (want.length ? Array.isArray(got) && fits(got, notes) : Array.isArray(got) && !got.length),
  asks: {
    views: { notes: { type: 'row', label: 'notes, places counted from 0' }, heights: { type: 'row', bars: true, label: 'heights that fit' } },
    *steps({ notes }) {
      const none = notes.map(() => null), row = [6, 4, 5, 7, 2, 3, 1]
      const draw = (say, tone = {}, heights = none, marks = {}) => ({ say, notes: { cells: notes, tone }, heights: { cells: heights, tone: marks } })
      yield draw('Seven pupils. Each note is the place, counted from 0, of the first taller one on the right.')
      yield draw('The first pupil noted 3. So place 3, counted from 0, is taller, and the two between are smaller than the first.', { now: [0], good: [3], gone: [1, 2] })
      yield draw('Three pupils noted -1. Nobody behind them is taller.', { now: [3, 5, 6] })
      yield draw('These heights fit. Check the first note: 4 and 5 are smaller than 6, and then comes the 7.', { now: [0], good: [3] }, row, { now: [0], gone: [1, 2], good: [3] })
      yield draw('Other rows can fit too, like this one. Each of them is a right answer.', {}, [4, 2, 3, 7, 1, 6, 5], { good: range(0, 7) })
    },
  },
  hidden: [
    { name: 'A single pupil', in: { notes: [-1] }, breaks: 'Expecting at least one taller pupil. One alone sees nobody and gets the height 1.' },
    { name: 'Two who see the same one', in: { notes: [2, 2, -1] }, breaks: 'Giving the larger height to the one who stands nearer. The first of the two looks past the second, so the first is taller.', catches: ['Serves the later ones with the same note first'] },
    { name: 'The near one is the tallest', in: { notes: [3, 2, 3, 4, -1] }, breaks: 'Believing that whoever looks far is tall. Place 3, counted from 0, looks only one place far and is taller than the first pupil.', catches: ['Takes a far look for a tall pupil'] },
    { name: 'Nobody taller, but hidden', in: { notes: [4, -1, 4, 4, -1] }, breaks: 'Taking the -1 for a small number. The second pupil stands between the first and a taller one, so there is a taller one for the second too.', catches: ['Takes -1 for a place near by', 'Hands out heights and never checks'] },
    { name: 'Crossing far apart', in: { notes: [3, 2, 4, 4, -1] }, breaks: 'Comparing each note only with the one next to it. The first and the third note cross, and the short one between them hides it.', catches: ['Compares only neighbouring notes', 'Hands out heights and never checks'] },
    { name: 'Smaller and smaller', in: { notes: [-1, -1, -1, -1] }, breaks: 'Allowing only one pupil without a taller one. Here all four see nobody, and the heights are 4, 3, 2, 1.', catches: ['Allows only one pupil who sees nobody', 'Serves the later ones with the same note first'] },
    { name: 'Two families behind each other', in: { notes: [2, 2, 5, 4, 5, -1] }, breaks: 'Mixing up two things: a pupil is smaller than the one it sees, and taller than all between, also those who see somebody else.', catches: ['Serves the later ones with the same note first', 'Takes a far look for a tall pupil'] },
    { name: 'One wrong note at the end', in: { notes: [1, 2, 3, 5, -1, -1] }, breaks: 'Stopping the check too early. All is well up to the last pupil but one. A taller one stands right behind, and still the note says -1.', catches: ['Takes -1 for a place near by'] },
    { name: 'Crossing behind a good part', in: { notes: [-1, 5, 3, 6, 5, 6, -1] }, breaks: 'Comparing neighbours only, or not at all. Place 3, counted from 0, stands under the arrow that ends at 5 and still looks on to 6.', catches: ['Compares only neighbouring notes', 'Hands out heights and never checks'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ notes: notesOf(r.shuffle(range(1, n + 1))) }), breaks: 'Small mistakes with the order among pupils who see the same one. Arrows of every length are nested in each other here.', catches: ['Serves the later ones with the same note first', 'Takes a far look for a tall pupil', 'Allows only one pupil who sees nobody'] },
    { name: 'Largest size, a wrong note at the end', size: 200000, make: (r, n) => ({ notes: [...range(1, n - 2), n - 1, -1, -1] }), want: () => [], breaks: 'Trusting the notes. 199,999 of them are fine, only the pupil before the last one cannot have noted -1.', catches: ['Hands out heights and never checks', 'Takes -1 for a place near by'] },
    { name: 'Largest size, two long arrows cross', size: 200000, make: (r, n) => { const h = n >> 1; return { notes: [h, ...Array(h - 2).fill(h - 1), ...Array(n - h).fill(n - 1), -1] } }, want: () => [], breaks: 'Comparing each note only with its neighbour. The first arrow and the one from the middle cross, with 99,998 pupils between them.', catches: ['Compares only neighbouring notes', 'Hands out heights and never checks'] },
    { name: 'Largest size, all see the last one', size: 200000, make: (r, n) => ({ notes: [...Array(n - 1).fill(n - 1), -1] }), want: ({ notes: { length: n } }) => [...range(1, n).reverse(), n], breaks: 'The order among 199,999 pupils who all noted the same place. From left to right they have to get smaller.', catches: ['Serves the later ones with the same note first'] },
    { name: 'Largest size, each sees the next', size: 200000, make: 'worst', want: ({ notes }) => range(1, notes.length + 1), breaks: 'Searching for the tallest again and again from the left, 20 billion looks. Or a function that calls itself, 200,000 levels deep.', catches: ['split-at-the-tallest'] },
  ],
  random: (r, n = r.int(1, 8)) => {
    const notes = notesOf(r.shuffle(range(1, n + 1)))
    if (n > 1 && n <= 8 && r.chance(0.4)) {
      const i = r.int(0, n - 2)
      notes[i] = r.chance(0.3) ? -1 : r.int(i + 1, n - 1)
    }
    return { notes }
  },
  worst: (n) => ({ notes: [...range(1, n), -1] }),

  approaches: [
    {
      id: 'split-at-the-tallest',
      name: 'Find the tallest, then split the row',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each pupil is the tallest of one part, and to find it you look through this part. If it always stands at the far end, that makes n²/2 looks: 20 billion for 200,000 pupils.',
      idea: [
        'The tallest of all noted -1. Others may have noted -1 too, but they stand further right, because everybody on the left of the tallest sees at least this one. So the tallest is the first pupil from the left with a -1. Give this one the largest height.',
        'Now the row falls into two parts. Those on the left can look at most as far as the tallest, so for them the tallest is the end of the world. In their part the tallest is again the first one who looks right to the end. The same holds for the part on the right.',
        'If in some part nobody looks to its end, the notes contradict each other.',
      ],
      right: 'In each part everybody has to see something at its end or before, because the pupil there is taller than the whole part. The first one who looks to the end is not hidden by anybody of this part, and everybody before it sees somebody earlier. So it must be the tallest of the part. Each step is forced, so if it fails, no row fits. Which of the two parts gets the larger heights does not matter, since nobody sees from one part into the other.',
      use: 'For short rows. It also shows how many choices there are: each split leaves open how the heights are shared between left and right.',
      views: { notes: { type: 'row', label: 'notes, places counted from 0' }, row: { type: 'row', bars: true, label: 'heights given so far' } },
      *steps({ notes }) {
        const n = notes.length, goals = notes.map((g) => (g < 0 ? n : g)), row = Array(n).fill(null), parts = [[0, n]]
        let height = n
        yield { at: 'begin', say: `${n === 1 ? 'One pupil' : `${n} pupils`} and the heights 1 to ${n}. The whole row is one part, and behind its end there is nobody.`, vars: {}, notes: { cells: notes }, row: { cells: [...row] } }
        while (parts.length) {
          const [start, end] = parts.pop()
          if (start === end) continue
          let i = start
          while (i < end && goals[i] !== end) i++
          const rest = range(0, n).filter((j) => j < start || j >= end)
          if (i === end) {
            yield { at: ['part', 'look', 'none'], say: `The part with ${part(start, end)}: nobody there sees ${who(end, n)}. But whoever is tallest would have to. So no row fits.`, vars: { start, end }, notes: { cells: notes, tone: { bad: range(start, end), gone: rest } }, row: { cells: [...row] } }
            return []
          }
          row[i] = height--
          yield {
            at: ['part', 'look', 'give'],
            say: `${part(start, end)[0].toUpperCase()}${part(start, end).slice(1)}: ${end - start === 1 ? `this pupil sees ${who(end, n)}, as it should be,` : `the first one who sees ${who(end, n)} is place ${i}. It is the tallest here`} and gets ${row[i]}.`,
            vars: { start, end }, notes: { cells: notes, tone: { now: [i], pair: range(start, end).filter((j) => j !== i), gone: rest } }, row: { cells: [...row], tone: { now: [i] } },
          }
          parts.push([start, i], [i + 1, end])
        }
        yield { at: 'done', say: 'Every part had somebody who looked to its end. These heights fit all the notes.', vars: {}, notes: { cells: notes }, row: { cells: [...row], tone: { good: range(0, n) } } }
        return row
      },
      code: {
        python: `
def row_from_notes(notes):
    n = len(notes)
    goals = [n if g < 0 else g for g in notes]   #@ begin
    row, height = [0] * n, n                     #@ begin
    parts = [(0, n)]                             #@ begin
    while parts:
        start, end = parts.pop()                 #@ part
        if start == end:                         #@ part
            continue
        i = start                                #@ look
        while i < end and goals[i] != end:       #@ look
            i += 1
        if i == end:                             #@ look
            return []                            #@ none
        row[i] = height                          #@ give
        height -= 1                              #@ give
        parts.append((start, i))                 #@ give
        parts.append((i + 1, end))               #@ give
    return row                                   #@ done
`,
        js: `
function rowFromNotes(notes) {
  const n = notes.length;
  const goals = notes.map((g) => (g < 0 ? n : g));   //@ begin
  const row = Array(n).fill(0);                  //@ begin
  let height = n;                                //@ begin
  const parts = [[0, n]];                        //@ begin
  while (parts.length) {
    const [start, end] = parts.pop();            //@ part
    if (start === end) continue;                 //@ part
    let i = start;                               //@ look
    while (i < end && goals[i] !== end) i++;     //@ look
    if (i === end) return [];                    //@ look none
    row[i] = height--;                           //@ give
    parts.push([start, i], [i + 1, end]);        //@ give
  }
  return row;                                    //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] rowFromNotes(int[] notes) {
    int n = notes.length, height = n;            //@ begin
    int[] goals = new int[n], row = new int[n];  //@ begin
    for (int i = 0; i < n; i++) goals[i] = notes[i] < 0 ? n : notes[i];   //@ begin
    Deque<int[]> parts = new ArrayDeque<>();     //@ begin
    parts.push(new int[]{0, n});                 //@ begin
    while (!parts.isEmpty()) {
      int[] part = parts.pop();                  //@ part
      int start = part[0], end = part[1];        //@ part
      if (start == end) continue;                //@ part
      int i = start;                             //@ look
      while (i < end && goals[i] != end) i++;    //@ look
      if (i == end) return new int[0];           //@ look none
      row[i] = height--;                         //@ give
      parts.push(new int[]{start, i});           //@ give
      parts.push(new int[]{i + 1, end});         //@ give
    }
    return row;                                  //@ done
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> rowFromNotes(vector<int>& notes) {
  int n = notes.size(), height = n;              //@ begin
  vector<int> goals(notes), row(n);              //@ begin
  for (int& g : goals) if (g < 0) g = n;         //@ begin
  vector<pair<int, int>> parts = {{0, n}};       //@ begin
  while (!parts.empty()) {
    auto [start, end] = parts.back();            //@ part
    parts.pop_back();                            //@ part
    if (start == end) continue;                  //@ part
    int i = start;                               //@ look
    while (i < end && goals[i] != end) i++;      //@ look
    if (i == end) return {};                     //@ look none
    row[i] = height--;                           //@ give
    parts.push_back({start, i});                 //@ give
    parts.push_back({i + 1, end});               //@ give
  }
  return row;                                    //@ done
}
`,
      },
    },
    {
      id: 'level-by-level-then-check',
      name: 'Serve those who see the same one, then check',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each pupil is hung up once, gets a height once, and in the check goes onto a stack once and comes off once.',
      idea: [
        'Two things are known about heights. A pupil is smaller than the one it noted. And of two who noted the same one, the left one is taller, because it looks past the other.',
        'So make a list of watchers for each place: who noted it? And one list for those who noted nobody. Hand out the heights from the largest down. First serve the list of nobody from left to right, then the watchers of the one who was served first, then those of the second, and so on.',
        'That is a guess: if any row fits, this one does. So at the end write down the notes that this row really gives, with a stack as for any question about the next larger value. If one of them differs, return an empty list.',
      ],
      right: 'Assume some row fits. Take a pupil p who noted q, and anybody between them. This one cannot look past q, and following the notes from there you come to another watcher of q, to the right of p. That watcher is served after p, and all below it still later. So everybody between is smaller than p, and q was served before p. That is what the note says. If no row fits, the check finds out, since it compares every note.',
      use: 'When you can say what a solution must look like if there is one. Build it without worrying, then check it with a program that you trust.',
      views: { notes: { type: 'row', label: 'notes, places counted from 0' }, watchers: { type: 'map', label: 'who noted it' }, row: { type: 'row', bars: true, label: 'heights' } },
      *steps({ notes }) {
        const n = notes.length, goals = notes.map((g) => (g < 0 ? n : g)), watchers = range(0, n + 1).map(() => []), row = Array(n).fill(null)
        goals.forEach((g, i) => watchers[g].push(i))
        const lists = (tone = {}) => ({ pairs: range(0, n + 1).reverse().filter((g) => watchers[g].length).map((g) => [g === n ? 'nobody' : g, watchers[g].join(' ')]), tone })
        yield { at: 'hang', say: `Sort the pupils by their notes, places counted from 0. Place${watchers[n].length > 1 ? 's' : ''} ${spoken(watchers[n])} noted nobody.`, vars: {}, notes: { cells: notes }, watchers: lists(), row: { cells: [...row] } }
        let height = n
        const queue = [n]
        for (const goal of queue) {
          if (!watchers[goal].length) continue
          const from = height
          for (const i of watchers[goal]) { row[i] = height--; queue.push(i) }
          yield { at: ['serve', 'give'], say: `${goal === n ? 'Those who noted nobody' : `Now those who noted place ${goal}`}, from left to right: ${watchers[goal].length === 1 ? `only place ${watchers[goal][0]}, it gets ${from}` : `places ${spoken(watchers[goal])} get ${from} down to ${height + 1}`}.`, vars: { height }, notes: { cells: notes, tone: { now: watchers[goal], good: goal < n ? [goal] : [] } }, watchers: lists({ now: [goal === n ? 'nobody' : goal] }), row: { cells: [...row], tone: { now: watchers[goal], good: goal < n ? [goal] : [] } } }
        }
        const real = notesOf(row), wrong = real.findIndex((x, i) => x !== notes[i])
        if (wrong >= 0) {
          yield { at: ['check', 'differs'], say: `The check: in this row place ${wrong} sees ${real[wrong] < 0 ? 'nobody taller' : `place ${real[wrong]} first`}, but the note says ${notes[wrong]}. So no row fits at all.`, vars: {}, notes: { cells: notes, tone: { bad: [wrong] } }, watchers: lists(), row: { cells: [...row], tone: { now: [wrong], bad: real[wrong] < 0 ? [] : [real[wrong]] } } }
          return []
        }
        yield { at: ['check', 'done'], say: 'The check: a stack finds the first taller one for everybody, and all the notes agree.', vars: {}, notes: { cells: notes, tone: { good: range(0, n) } }, watchers: lists(), row: { cells: [...row], tone: { good: range(0, n) } } }
        return row
      },
      code: {
        python: `
def row_from_notes(notes):
    n = len(notes)
    goals = [n if g < 0 else g for g in notes]   #@ hang
    watchers = [[] for _ in range(n + 1)]        #@ hang
    for i in range(n):                           #@ hang
        watchers[goals[i]].append(i)             #@ hang

    row, height = [0] * n, n
    queue = [n]
    for goal in queue:                           #@ serve
        for i in watchers[goal]:                 #@ serve
            row[i] = height                      #@ give
            height -= 1                          #@ give
            queue.append(i)                      #@ give

    seen, stack = [n] * n, []                    #@ check
    for i in range(n):                           #@ check
        while stack and row[stack[-1]] < row[i]:   #@ check
            seen[stack.pop()] = i
        stack.append(i)                          #@ check
    if seen != goals:                            #@ check
        return []                                #@ differs
    return row                                   #@ done
`,
        js: `
function rowFromNotes(notes) {
  const n = notes.length;
  const goals = notes.map((g) => (g < 0 ? n : g));   //@ hang
  const watchers = Array.from({ length: n + 1 }, () => []);   //@ hang
  goals.forEach((g, i) => watchers[g].push(i));  //@ hang

  const row = Array(n).fill(0);
  let height = n;
  const queue = [n];
  for (const goal of queue) {                    //@ serve
    for (const i of watchers[goal]) {            //@ serve
      row[i] = height--;                         //@ give
      queue.push(i);                             //@ give
    }
  }

  const seen = Array(n).fill(n), stack = [];     //@ check
  for (let i = 0; i < n; i++) {                  //@ check
    while (stack.length && row[stack.at(-1)] < row[i]) {   //@ check
      seen[stack.pop()] = i;
    }
    stack.push(i);                               //@ check
  }
  if (seen.some((place, i) => place !== goals[i])) {   //@ check
    return [];                                   //@ differs
  }
  return row;                                    //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] rowFromNotes(int[] notes) {
    int n = notes.length;
    int[] goals = new int[n];                    //@ hang
    List<List<Integer>> watchers = new ArrayList<>();   //@ hang
    for (int i = 0; i <= n; i++) watchers.add(new ArrayList<>(2));   //@ hang
    for (int i = 0; i < n; i++) {                //@ hang
      goals[i] = notes[i] < 0 ? n : notes[i];    //@ hang
      watchers.get(goals[i]).add(i);             //@ hang
    }

    int[] row = new int[n];
    int height = n;
    Queue<Integer> queue = new ArrayDeque<>(List.of(n));
    while (!queue.isEmpty()) {
      for (int i : watchers.get(queue.poll())) {   //@ serve
        row[i] = height--;                       //@ give
        queue.add(i);                            //@ give
      }
    }

    int[] seen = new int[n], stack = new int[n];   //@ check
    Arrays.fill(seen, n);                        //@ check
    int size = 0;                                //@ check
    for (int i = 0; i < n; i++) {                //@ check
      while (size > 0 && row[stack[size - 1]] < row[i]) {   //@ check
        seen[stack[--size]] = i;
      }
      stack[size++] = i;                         //@ check
    }
    if (!Arrays.equals(seen, goals)) {           //@ check
      return new int[0];                         //@ differs
    }
    return row;                                  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> rowFromNotes(vector<int>& notes) {
  int n = notes.size();
  vector<int> goals(notes);                      //@ hang
  vector<vector<int>> watchers(n + 1);           //@ hang
  for (int i = 0; i < n; i++) {                  //@ hang
    if (goals[i] < 0) goals[i] = n;              //@ hang
    watchers[goals[i]].push_back(i);             //@ hang
  }

  vector<int> row(n), queue = {n};
  int height = n;
  for (size_t next = 0; next < queue.size(); next++) {   //@ serve
    for (int i : watchers[queue[next]]) {        //@ serve
      row[i] = height--;                         //@ give
      queue.push_back(i);                        //@ give
    }
  }

  vector<int> seen(n, n), stack;                 //@ check
  for (int i = 0; i < n; i++) {                  //@ check
    while (!stack.empty() && row[stack.back()] < row[i]) {   //@ check
      seen[stack.back()] = i;
      stack.pop_back();
    }
    stack.push_back(i);                          //@ check
  }
  if (seen != goals) {                           //@ check
    return {};                                   //@ differs
  }
  return row;                                    //@ done
}
`,
      },
    },
    {
      id: 'open-arrows-on-a-stack',
      name: 'Open arrows on a stack, then count',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to the right, in which each arrow is opened and closed once, and one walk back with one line of arithmetic for each pupil. There are no lists of lists.',
      idea: [
        'Think of each note as an arrow from the pupil to the place. In notes that fit, arrows never cross: whoever stands under an arrow is smaller than its owner, so nobody there can look further than the arrow goes.',
        'Walk to the right and keep the open arrows on a stack. At place i all arrows that end there are closed. They lie on top. Then the arrow of i is opened, and it may not go further than the one that is on top now. On the way note for each place where its block begins: the block is the pupil with all those who look to it directly or over others.',
        'Then walk back from right to left and count. Directly below its goal a pupil has to leave room only for the blocks that belong to the same goal and stand further left. So its height is that of the goal, minus 1, minus the number of pupils in those blocks.',
      ],
      right: 'If two arrows cross, no row fits, as shown above. If none cross, the blocks below one goal lie side by side without gaps and end right before it. The rule gives the goal the largest height of its block, and then to the left blocks larger heights than to the right ones. Everybody between a pupil and its goal belongs to a block further right, so they are all smaller. Each height is given once, because blocks get separate ranges.',
      use: 'When you only need to know whether the notes fit: then the first walk is enough. Brackets of several kinds are checked in the same way.',
      views: { notes: { type: 'row', label: 'notes, places counted from 0' }, stack: { type: 'stack', label: 'open arrows, from>to' }, row: { type: 'row', bars: true, label: 'heights' } },
      *steps({ notes }) {
        const n = notes.length, goals = notes.map((g) => (g < 0 ? n : g)), begin = range(0, n + 1), stack = [], row = Array(n).fill(null)
        const open = () => stack.map((i) => `${i}>${goals[i] === n ? 'end' : goals[i]}`)
        yield { at: 'begin', say: 'No arrow is open. First we look whether any two of them cross.', vars: {}, notes: { cells: notes }, stack: { cells: [] }, row: { cells: [...row] } }
        for (let i = 0; i < n; i++) {
          const closed = []
          while (stack.length && goals[stack.at(-1)] === i) { begin[i] = begin[stack.at(-1)]; closed.push(stack.pop()) }
          const top = stack.at(-1)
          const first = closed.length ? `Place ${i} closes ${closed.length === 1 ? 'the arrow' : 'the arrows'} of ${spoken(closed)}. ` : ''
          if (stack.length && goals[top] < goals[i]) {
            yield { at: [...(closed.length ? ['close'] : []), 'cross', 'none'], say: `${first}The arrow of place ${i} to ${who(goals[i], n)} goes further than the open one from ${top} to ${goals[top]}. They cross, so no row fits.`, vars: { i }, notes: { cells: notes, at: { i }, tone: { bad: [top, i] } }, stack: { cells: open() }, row: { cells: [...row] } }
            return []
          }
          stack.push(i)
          yield { at: [...(closed.length ? ['close'] : []), 'cross', 'open'], say: `${first}${first ? 'Its own goes' : `The arrow of place ${i} goes`} to ${who(goals[i], n)}${top === undefined ? '' : `, not further than the one of ${top}`}.${begin[i] < i ? ` Its block begins at ${begin[i]}.` : ''}`, vars: { i }, notes: { cells: notes, at: { i }, tone: { now: [i], pair: range(begin[i], i) } }, stack: { cells: open(), tone: { now: [stack.length - 1] } } }
        }
        begin[n] = 0
        row[n] = n + 1
        const shown = () => row.slice(0, n)
        yield { at: 'top', say: `No two arrows cross. Now walk back and hand out the heights. Nobody, behind the end, counts as ${n + 1}.`, vars: {}, notes: { cells: notes }, stack: { cells: [] }, row: { cells: shown() } }
        for (let i = n - 1; i >= 0; i--) {
          const g = goals[i], left = begin[i] - begin[g]
          row[i] = row[g] - 1 - left
          yield { at: 'count', say: `Place ${i} sees ${who(g, n)}${g < n ? ` with ${row[g]}` : ''}. ${left ? `${left === 1 ? 'One pupil' : `${left} pupils`} in blocks further left ${left === 1 ? 'needs' : 'need'} larger heights: ${row[g]} - 1 - ${left} = ${row[i]}.` : `No block lies further left: ${row[g]} - 1 = ${row[i]}.`}`, vars: { i }, notes: { cells: notes, at: { i }, tone: { now: [i], good: g < n ? [g] : [], pair: range(begin[g], begin[i]) } }, row: { cells: shown(), tone: { now: [i], good: g < n ? [g] : [] } } }
        }
        yield { at: 'done', say: 'Each height was given once, and every note is true.', vars: {}, notes: { cells: notes }, row: { cells: shown(), tone: { good: range(0, n) } } }
        return shown()
      },
      code: {
        python: `
def row_from_notes(notes):
    n = len(notes)
    goals = [n if g < 0 else g for g in notes]   #@ begin
    begin = list(range(n)) + [0]                 #@ begin
    stack = []                                   #@ begin
    for i in range(n):
        while stack and goals[stack[-1]] == i:
            begin[i] = begin[stack.pop()]        #@ close
        if stack and goals[stack[-1]] < goals[i]:   #@ cross
            return []                            #@ none
        stack.append(i)                          #@ open

    row = [0] * n + [n + 1]                      #@ top
    for i in range(n - 1, -1, -1):
        goal = goals[i]                          #@ count
        row[i] = row[goal] - 1 - (begin[i] - begin[goal])   #@ count
    return row[:n]                               #@ done
`,
        js: `
function rowFromNotes(notes) {
  const n = notes.length;
  const goals = notes.map((g) => (g < 0 ? n : g));   //@ begin
  const begin = [...notes.keys(), 0];            //@ begin
  const stack = [];                              //@ begin
  for (let i = 0; i < n; i++) {
    while (stack.length && goals[stack.at(-1)] === i) {
      begin[i] = begin[stack.pop()];             //@ close
    }
    if (stack.length && goals[stack.at(-1)] < goals[i]) {   //@ cross
      return [];                                 //@ none
    }
    stack.push(i);                               //@ open
  }

  const row = Array(n + 1).fill(n + 1);          //@ top
  for (let i = n - 1; i >= 0; i--) {
    const goal = goals[i];                       //@ count
    row[i] = row[goal] - 1 - (begin[i] - begin[goal]);   //@ count
  }
  return row.slice(0, n);                        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] rowFromNotes(int[] notes) {
    int n = notes.length, size = 0;              //@ begin
    int[] goals = new int[n], stack = new int[n];   //@ begin
    int[] begin = new int[n + 1];                //@ begin
    for (int i = 0; i < n; i++) {
      goals[i] = notes[i] < 0 ? n : notes[i];
      begin[i] = i;
      while (size > 0 && goals[stack[size - 1]] == i) {
        begin[i] = begin[stack[--size]];         //@ close
      }
      if (size > 0 && goals[stack[size - 1]] < goals[i]) {   //@ cross
        return new int[0];                       //@ none
      }
      stack[size++] = i;                         //@ open
    }

    int[] row = new int[n + 1];                  //@ top
    row[n] = n + 1;                              //@ top
    for (int i = n - 1; i >= 0; i--) {
      int goal = goals[i];                       //@ count
      row[i] = row[goal] - 1 - (begin[i] - begin[goal]);   //@ count
    }
    return Arrays.copyOf(row, n);                //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> rowFromNotes(vector<int>& notes) {
  int n = notes.size();
  vector<int> goals(notes), begin(n + 1), stack;   //@ begin
  for (int i = 0; i < n; i++) {
    if (goals[i] < 0) goals[i] = n;
    begin[i] = i;
    while (!stack.empty() && goals[stack.back()] == i) {
      begin[i] = begin[stack.back()];            //@ close
      stack.pop_back();                          //@ close
    }
    if (!stack.empty() && goals[stack.back()] < goals[i]) {   //@ cross
      return {};                                 //@ none
    }
    stack.push_back(i);                          //@ open
  }

  vector<int> row(n + 1, n + 1);                 //@ top
  for (int i = n - 1; i >= 0; i--) {
    int goal = goals[i];                         //@ count
    row[i] = row[goal] - 1 - (begin[i] - begin[goal]);   //@ count
  }
  row.pop_back();                                //@ done
  return row;                                    //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Serves the later ones with the same note first',
      js: `
function rowFromNotes(notes) {
  const n = notes.length, watchers = Array.from({ length: n + 1 }, () => []);
  notes.forEach((g, i) => watchers[g < 0 ? n : g].push(i));
  const row = Array(n).fill(0), stack = [n];
  let height = n;
  while (stack.length) {
    const here = stack.pop();
    if (here < n) row[here] = height--;
    for (const i of watchers[here]) stack.push(i);
  }
  return row;
}
`,
    },
    {
      name: 'Hands out heights and never checks',
      js: `
function rowFromNotes(notes) {
  const n = notes.length, watchers = Array.from({ length: n + 1 }, () => []);
  notes.forEach((g, i) => watchers[g < 0 ? n : g].push(i));
  const row = Array(n).fill(0), queue = [n];
  let height = n;
  for (const goal of queue) for (const i of watchers[goal]) { row[i] = height--; queue.push(i); }
  return row;
}
`,
    },
    {
      name: 'Takes a far look for a tall pupil',
      js: `
function rowFromNotes(notes) {
  const n = notes.length, goals = notes.map((g) => (g < 0 ? n : g)), stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length && goals[stack.at(-1)] === i) stack.pop();
    if (stack.length && goals[stack.at(-1)] < goals[i]) return [];
    stack.push(i);
  }
  const order = [...notes.keys()].sort((a, b) => (goals[b] - b) - (goals[a] - a) || b - a), row = Array(n);
  order.forEach((i, k) => { row[i] = n - k; });
  return row;
}
`,
    },
    {
      name: 'Takes -1 for a place near by',
      js: `
function rowFromNotes(notes) {
  const n = notes.length, goals = notes.map((g) => (g < 0 ? n : g)), stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length && notes[stack.at(-1)] === i) stack.pop();
    if (stack.length && notes[stack.at(-1)] >= 0 && notes[stack.at(-1)] < notes[i]) return [];
    stack.push(i);
  }
  const watchers = Array.from({ length: n + 1 }, () => []);
  goals.forEach((g, i) => watchers[g].push(i));
  const row = Array(n).fill(0), queue = [n];
  let height = n;
  for (const goal of queue) for (const i of watchers[goal]) { row[i] = height--; queue.push(i); }
  return row;
}
`,
    },
    {
      name: 'Compares only neighbouring notes',
      js: `
function rowFromNotes(notes) {
  const n = notes.length, goals = notes.map((g) => (g < 0 ? n : g));
  for (let i = 0; i + 1 < n; i++) if (goals[i] > i + 1 && goals[i + 1] > goals[i]) return [];
  const watchers = Array.from({ length: n + 1 }, () => []);
  goals.forEach((g, i) => watchers[g].push(i));
  const row = Array(n).fill(0), queue = [n];
  let height = n;
  for (const goal of queue) for (const i of watchers[goal]) { row[i] = height--; queue.push(i); }
  return row;
}
`,
    },
    {
      name: 'Allows only one pupil who sees nobody',
      js: `
function rowFromNotes(notes) {
  const n = notes.length, goals = notes.map((g) => (g < 0 ? n : g)), begin = [...notes.keys(), 0], stack = [];
  if (notes.filter((g) => g < 0).length !== 1) return [];
  for (let i = 0; i < n; i++) {
    while (stack.length && goals[stack.at(-1)] === i) begin[i] = begin[stack.pop()];
    if (stack.length && goals[stack.at(-1)] < goals[i]) return [];
    stack.push(i);
  }
  const row = Array(n + 1).fill(n + 1);
  for (let i = n - 1; i >= 0; i--) row[i] = row[goals[i]] - 1 - (begin[i] - begin[goals[i]]);
  return row.slice(0, n);
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the order among those with the same note', text: 'Two pupils who see the same one are not free to choose. The left one looks past the right one, so it is taller. Whoever puts them on a stack and takes the last one first turns the order round.', wrong: 'Serves the later ones with the same note first', shows: { notes: [2, 2, -1] } },
    { title: 'Returning a row without checking', text: 'Handing out the heights always works, even when the notes are nonsense. Either look for crossing arrows before, or write down the notes of your row at the end and compare.', wrong: 'Hands out heights and never checks', shows: { notes: [2, 3, -1, -1] } },
    { title: 'Comparing -1 as if it were a place', text: 'A -1 is an arrow that goes past the end of the row, so it reaches further than all the others. If you compare the numbers as they are, it looks like the shortest. Replace it by n first.', wrong: 'Takes -1 for a place near by', shows: { notes: [4, -1, 4, 4, -1] } },
    { title: 'Looking for crossings only next door', text: 'Arrows can cross although all neighbours fit together, because a short arrow lies between them. You need the nearest arrow that is still open, and a stack has it on top.', wrong: 'Compares only neighbouring notes', shows: { notes: [3, 2, 4, 4, -1] } },
    { title: 'Ranking by how far somebody sees', text: 'A tall pupil right in front of an even taller one sees only one place far. The distance says nothing by itself. What counts is who sees whom.', wrong: 'Takes a far look for a tall pupil', shows: { notes: [3, 2, 3, 4, -1] } },
  ],
  questions: [
    { q: 'My row differs from the one shown. Is it wrong?', a: 'Not if each height from 1 to n occurs once and every note is true. Only then is it compared with your notes, and every such row counts. For the first sample there are 40 of them.' },
    { q: 'How many rows fit the same notes?', a: 'Split the row at its tallest again and again. Each pupil is then the tallest of one part. Multiply all numbers from 1 to n and divide by the sizes of all these parts. That is the number of rows. In the first sample it is 5,040 / (7 · 3 · 2 · 1 · 3 · 1 · 1) = 40.' },
    { q: 'What does this have to do with brackets?', a: 'An arrow opens at the pupil and closes at the place it notes. In a correct text of brackets a pair that opens inside another one also closes inside. Here it is the same, only that several arrows may close at the same place.' },
    { q: 'Could I also compare pupils in a graph and sort them by their needs?', a: 'Yes. Draw an edge from each pupil to all it must be taller than and hand out the heights in such an order. But with all pupils between that can be 20 billion edges. Two kinds are enough: to the one you noted, and to the next pupil with the same note.' },
    { q: 'What if the notes named the next smaller one, or looked to the left?', a: 'For smaller ones hand out the heights from 1 upwards instead of from n down. For looking to the left turn the row round, solve it, and turn the result back.' },
  ],
  related: ['next-larger-value-to-the-right', 'order-from-counts-of-larger-ones', 'are-the-brackets-closed-properly', 'order-tasks-by-what-they-need'],
}
