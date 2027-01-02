const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const NAMES = 'ABCDEFGH'
const named = (list) => list.map((i) => NAMES[i])
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const minutes = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
// The order that is best: short cuts first, short coats of paint last
function bestOrder(cut, paint) {
  const all = range(0, cut.length)
  return { front: all.filter((i) => cut[i] <= paint[i]).sort((x, y) => cut[x] - cut[y]), back: all.filter((i) => cut[i] > paint[i]).sort((x, y) => paint[y] - paint[x]) }
}
// Both machines as rows of bars, for the first pieces of an order
function plan(cut, paint, order) {
  const bars = [], row = [], waits = []
  let sawn = 0, done = 0
  for (const i of order) {
    bars.push([sawn, sawn + cut[i], NAMES[i]]); row.push(0)
    sawn += cut[i]
    if (sawn > done) waits.push([done, sawn])
    const begins = Math.max(done, sawn)
    done = begins + paint[i]
    bars.push([begins, done, NAMES[i]]); row.push(1)
  }
  return { bars, row, waits, sawn, done }
}
const PIECES = { type: 'grid', label: 'minutes for each piece' }
const TIMES = { type: 'intervals', label: 'above the saw, below the paint booth' }

export default {
  rank: 22002,
  title: 'Two machines, one after the other',
  known: ['Johnson’s rule'],
  also: ['two machine flow shop', 'flow shop scheduling makespan', 'johnson algorithm', 'minimise total completion on two stations'],
  level: 'hard',
  sections: ['sorting'],
  parts: { greedy: 'job-scheduling', sorting: 'custom-order' },
  tags: ['greedy', 'sorting'],
  topics: ['sorting'],
  about: 'Every piece is cut first and painted afterwards, and each machine takes one piece at a time. Find the order that is finished earliest.',

  task: [
    'In a workshop every piece goes through two machines: first the saw, then the paint booth. Piece `i` takes `cut[i]` minutes on the saw and `paint[i]` minutes in the booth.',
    'Each machine works on one piece at a time and does not stop in the middle of it. A piece can be painted only when it has been cut completely. Between the two machines pieces may wait as long as they like.',
    'You choose the order of the pieces, the same one for both machines. Return after how many minutes everything can be cut and painted at the earliest.',
  ],
  call: {
    name: 'earliestEnd',
    takes: {
      cut: { type: 'int[]', label: 'Minutes on the saw', min: 1, max: 1000000, least: 1, upTo: 200000, most: 6 },
      paint: { type: 'int[]', label: 'Minutes in the paint booth', min: 1, max: 1000000, least: 1, upTo: 200000, most: 6 },
    },
    gives: 'long',
    valid: ({ cut, paint }) => (cut.length === paint.length ? undefined : 'Each piece needs a time on the saw and one in the booth.'),
  },
  examples: [
    { in: { cut: [4, 9, 8, 1, 6], paint: [2, 6, 9, 7, 5] }, out: 31, why: 'Call the pieces A to E. In the order D, C, B, E, A the booth waits for the first minute and once more for one minute, before C. With 29 minutes of painting that makes 31.' },
    { in: { cut: [3, 7], paint: [4, 2] }, out: 12, why: 'The first piece first: it is painted until minute 7, the second one is cut by 10 and painted by 12. The other way round it takes 13 minutes.' },
    { in: { cut: [5], paint: [3] }, out: 8, why: 'A single piece needs both times.' },
  ],
  limits: [
    { is: '1 to 200,000 pieces', so: 'Searching all pieces for the next one each time makes 20 billion steps. Sorting them once is enough.' },
    { is: 'Each time 1 to 1,000,000 minutes', so: 'The answer can reach 200 billion minutes. Java and C++ need 64 bits for that.' },
  ],
  hints: [
    'The saw never has to wait. Only the booth can, so you want as little waiting there as possible. When does it have to wait?',
    'Look at two pieces that follow each other. While the first one is painted, the second one is cut. How long do both machines work at the same time, and what makes this time short?',
    'Of the four times of two pieces look at the smallest one. Put its piece so that this time is not the one that overlaps. What does that mean for a short cut, and what for a short coat of paint?',
  ],
  asks: {
    views: { pieces: PIECES, times: TIMES },
    *steps({ cut, paint }) {
      const pieces = (tone = {}) => ({ rows: [cut, paint], left: ['cut', 'paint'], top: named(range(0, cut.length)), tone }), show = (order, tone = {}) => { const { bars, row } = plan(cut, paint, order); return { bars, row, tone } }
      yield { say: 'Five pieces, and the minutes that each one needs on the saw and in the booth.', pieces: pieces(), times: { bars: [], row: [] } }
      yield { say: 'Begin with A, for example. The saw has it for 4 minutes, and the booth can only start after that.', pieces: pieces({ now: [[0, 0], [1, 0]] }), times: show([0], { now: [0, 1] }) }
      yield { say: 'B next. The saw goes on at once, but the booth is ready after 6 minutes and waits for B until minute 13.', pieces: pieces({ now: [[0, 1], [1, 1]] }), times: show([0, 1], { bad: [3] }) }
      yield { say: 'In the order A to E everything is ready after 37 minutes.', pieces: pieces(), times: show([0, 1, 2, 3, 4]) }
      yield { say: 'The best order needs 31 minutes. Asked for is only this number.', pieces: pieces(), times: { bars: [[0, 31, '31 minutes']], row: [0], tone: { good: [0] } } }
    },
  },
  hidden: [
    { name: 'One piece, both times', in: { cut: [1000000], paint: [1] }, breaks: 'Taking only the longer one of the two machines. A single piece needs one after the other.' },
    { name: 'Three pieces, one with a short coat', in: { cut: [4, 4, 5], paint: [7, 3, 7] }, breaks: 'Sorting by both times together. The second piece is the shortest in all, but its short coat of paint belongs to the end.', catches: ['Sorts by both times together'] },
    { name: 'A short cut and a shorter coat', in: { cut: [7, 2], paint: [6, 1] }, breaks: 'Short cuts first. The second piece has the shorter cut, but an even shorter coat of paint.', catches: ['Sorts by the time on the saw'] },
    { name: 'Two long coats of paint', in: { cut: [5, 8], paint: [8, 9] }, breaks: 'Long coats first. Then the booth waits 8 minutes at the start and not 5.', catches: ['Sorts by the time in the booth'] },
    { name: 'Two cuts longer than the paint', in: { cut: [5, 7], paint: [3, 4] }, breaks: 'Sorting by paint minus cut. That puts the first piece in front, −2 before −3, but the longer coat of the second one should come first.', catches: ['Sorts by the difference of the two times'] },
    { name: 'The booth waits twice', in: { cut: [7, 2, 8], paint: [8, 2, 7] }, breaks: 'A formula out of the two sums. 17 and 2 would be 19, but the booth has to wait in the middle as well.', catches: ['Takes the busier machine and one short time'] },
    { name: 'All cuts longer than the paint', in: { cut: [6, 7, 9], paint: [3, 5, 3] }, breaks: 'The right two groups, but the last group the wrong way round. The long coat of 5 has to go in front there.', catches: ['Puts the last group the wrong way round'] },
    { name: 'Equal times that lead in a circle', in: { cut: [3, 1, 1], paint: [3, 1, 4] }, breaks: 'One formula that compares two pieces, given to a sort function. The middle piece is equal to both others, but these are not equal to each other.', catches: ['Compares two pieces with one formula'] },
    { name: 'A piece that is equal to two others', in: { cut: [5, 1, 1, 2], paint: [2, 1, 5, 4] }, breaks: 'The same formula. The second piece is equal to the first and to the third, and hides that the third has to come long before the first.', catches: ['Compares two pieces with one formula'] },
    { name: 'All times equal', in: { cut: [3, 3, 3, 3], paint: [3, 3, 3, 3] }, breaks: 'Code that puts a piece with two equal times into both groups, or into none.' },
    { name: 'Given in the worst order', in: { cut: [9, 7, 4, 2, 1], paint: [1, 2, 4, 7, 9] }, breaks: 'Keeping the pieces as they come. Here every piece stands exactly where it does most harm.', catches: ['Sorts by both times together'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching all pieces that are left for the smallest time, again for every single one.', catches: ['from-both-ends'] },
    { name: 'Largest size, many equal times', size: 200000, make: (r, n) => ({ cut: r.ints(n, 1, 3), paint: r.ints(n, 1, 3) }), breaks: 'The same search again. With equal times everywhere it cannot stop early either.', catches: ['from-both-ends'] },
    { name: 'Largest size, the longest times', size: 200000, make: (r, n) => ({ cut: Array(n).fill(1000000), paint: Array(n).fill(1000000) }), want: ({ cut }) => (cut.length + 1) * 1000000, breaks: 'Sums in 32 bits. The end is at 200,001,000,000 minutes.', catches: ['from-both-ends'] },
  ],
  random(r, n = r.int(1, 6)) {
    const high = n > 6 ? 1000000 : r.pick([3, 9])
    return { cut: r.ints(n, 1, high), paint: r.ints(n, 1, high) }
  },
  worst: (n) => ({ cut: range(0, n).map((i) => 1 + ((i * 7919) % 99991)), paint: range(0, n).map((i) => 1 + ((i * 104729) % 99989)) }),

  approaches: [
    {
      id: 'from-both-ends',
      name: 'Fill the order from both ends',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n places all pieces that are left are searched. With 200,000 pieces that is a sum of about 20 billion looks.',
      idea: [
        'The order is a row of empty places. Search the shortest time of all, no matter on which machine.',
        'If it is a cut, this piece goes to the first free place at the front. Then the booth gets its first work early. If it is a coat of paint, the piece goes to the last free place at the end. There the saw has nothing left to do, so nobody misses the short coat.',
        'Cross the piece out and search the next shortest time. When all places are filled, let both machines run once and read off the end.',
      ],
      right: [
        'Look at two neighbours in any order. While the first is painted, the second is cut. Both machines work together only as long as the **shorter** of these two times, and every minute they work together is a minute won.',
        'The smallest of the four times would make this overlap as short as it can be. So it must not be one of the two: a smallest cut belongs to the first piece, a smallest coat to the second. If two neighbours stand the other way round, swap them. The pair is never finished later by that, and so nothing behind it is. Swap after swap leads to the order above.',
      ],
      use: 'For a few pieces by hand: cross out the shortest time and write the piece at the front or at the end.',
      views: { pieces: PIECES, order: { type: 'row', label: 'order, filled from both ends' }, times: TIMES },
      *steps({ cut, paint }) {
        const n = cut.length, order = Array(n).fill(null), used = []
        let first = 0, last = n - 1
        const left = () => range(0, n).filter((i) => !used.includes(i)), pieces = (tone = {}) => ({ rows: [cut, paint], left: ['cut', 'paint'], top: named(range(0, n)), tone: { ...tone, gone: used.flatMap((i) => [[0, i], [1, i]]).filter(([r, c]) => !Object.values(tone).flat().some(([x, y]) => x === r && y === c)) } })
        const row = (tone = {}) => ({ cells: order.map((i) => (i === null ? null : NAMES[i])), tone })
        yield { at: 'begin', say: `${n === 1 ? 'One piece' : `${n} pieces`}, and a row with a place for each. Search the shortest time of all.`, vars: {}, pieces: pieces(), order: row(), times: { bars: [], row: [] } }
        while (used.length < n) {
          const i = left().reduce((a, b) => (Math.min(cut[b], paint[b]) < Math.min(cut[a], paint[a]) ? b : a)), front = cut[i] <= paint[i], at = front ? first++ : last--
          order[at] = i; used.push(i)
          yield {
            at: ['search', front ? 'front' : 'back'],
            say: front ? `The shortest time left is the cut of ${NAMES[i]}, ${minutes(cut[i])}. So ${NAMES[i]} goes to the front${at ? ', to the first free place' : ': the booth can begin early'}.` : `The shortest time left is the paint of ${NAMES[i]}, ${minutes(paint[i])}. So ${NAMES[i]} goes to the end${at < n - 1 ? ', to the last free place' : ': no other piece waits behind it'}.`,
            vars: {}, pieces: pieces({ now: [[front ? 0 : 1, i]] }), order: row({ now: [at] }), times: { bars: [], row: [] },
          }
        }
        const { bars, row: rows, waits, done } = plan(cut, paint, order), wait = sum(waits.map(([a, b]) => b - a))
        yield { at: 'run', say: `Let the machines run. The booth waits ${minutes(wait)} in all${waits.length > 1 ? `, in ${waits.length} gaps` : ', at the start'}, and paints for ${sum(paint)}.`, vars: { done }, pieces: pieces(), order: row({ good: range(0, n) }), times: { bars, row: rows } }
        yield { at: 'end', say: `Everything is ready after ${minutes(done)}.`, vars: { done }, times: { bars, row: rows, tone: { good: [bars.length - 1] } } }
        return done
      },
      code: {
        python: `
def earliest_end(cut, paint):
    left = list(range(len(cut)))                       #@ begin
    front, back = [], []                               #@ begin
    while left:
        i = min(left, key=lambda k: min(cut[k], paint[k]))   #@ search
        left.remove(i)
        if cut[i] <= paint[i]:
            front.append(i)                            #@ front
        else:
            back.append(i)                             #@ back
    sawn = done = 0                                    #@ run
    for i in front + back[::-1]:                       #@ run
        sawn += cut[i]                                 #@ run
        done = max(done, sawn) + paint[i]              #@ run
    return done                                        #@ end
`,
        js: `
function earliestEnd(cut, paint) {
  const left = cut.map((_, i) => i), front = [], back = [];   //@ begin
  while (left.length > 0) {
    let at = 0, least = Infinity;
    for (let k = 0; k < left.length; k++) {            //@ search
      const i = left[k], short = cut[i] < paint[i] ? cut[i] : paint[i];   //@ search
      if (short < least) {                             //@ search
        least = short;
        at = k;
      }
    }
    const i = left[at];
    left[at] = left[left.length - 1];
    left.pop();
    if (cut[i] <= paint[i]) front.push(i);             //@ front
    else back.push(i);                                 //@ back
  }
  let sawn = 0, done = 0;                              //@ run
  for (const i of [...front, ...back.reverse()]) {     //@ run
    sawn += cut[i];                                    //@ run
    done = Math.max(done, sawn) + paint[i];            //@ run
  }
  return done;                                         //@ end
}
`,
        java: `
class Solution {
  static long earliestEnd(int[] cut, int[] paint) {
    int n = cut.length, first = 0, last = n - 1;       //@ begin
    int[] order = new int[n], left = new int[n];       //@ begin
    for (int i = 0; i < n; i++) left[i] = i;           //@ begin
    for (int size = n; size > 0; size--) {
      int at = 0, least = Integer.MAX_VALUE;
      for (int k = 0; k < size; k++) {                 //@ search
        int quick = Math.min(cut[left[k]], paint[left[k]]);   //@ search
        if (quick < least) {                           //@ search
          least = quick;
          at = k;
        }
      }
      int i = left[at];
      left[at] = left[size - 1];
      if (cut[i] <= paint[i]) order[first++] = i;      //@ front
      else order[last--] = i;                          //@ back
    }
    long sawn = 0, done = 0;                           //@ run
    for (int i : order) {                              //@ run
      sawn += cut[i];                                  //@ run
      done = Math.max(done, sawn) + paint[i];          //@ run
    }
    return done;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long earliestEnd(const vector<int>& cut, const vector<int>& paint) {
  const int n = cut.size();                            //@ begin
  int first = 0, last = n - 1;                         //@ begin
  vector<int> order(n), left(n);                       //@ begin
  for (int i = 0; i < n; i++) left[i] = i;             //@ begin
  for (int size = n; size > 0; size--) {
    int at = 0, least = INT_MAX;
    for (int k = 0; k < size; k++) {                   //@ search
      int quick = min(cut[left[k]], paint[left[k]]);   //@ search
      if (quick < least) {                             //@ search
        least = quick;
        at = k;
      }
    }
    int i = left[at];
    left[at] = left[size - 1];
    if (cut[i] <= paint[i]) order[first++] = i;        //@ front
    else order[last--] = i;                            //@ back
  }
  long long sawn = 0, done = 0;                        //@ run
  for (int i : order) {                                //@ run
    sawn += cut[i];                                    //@ run
    done = max(done, sawn) + paint[i];                 //@ run
  }
  return done;                                         //@ end
}
`,
      },
    },
    {
      id: 'two-sorted-groups',
      name: 'Two groups, each sorted once',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each piece goes into one of two lists, and both are sorted. After that one walk over the n pieces gives the end.',
      idea: [
        'Crossing out the shortest time again and again leads to an order you can write down at once. A piece goes to the front because its cut is the shorter one of its own two times, and to the end because its paint is.',
        'So make two groups. In the first are the pieces that are cut faster than painted, the shortest cut in front. They fill up the booth with work. In the second are all others, the longest paint in front. They live on this store of work and leave the short coats for the very end.',
        'Then let both machines run in this order. The saw goes on without a break. The booth begins a piece when it is free **and** the piece is cut.',
      ],
      right: 'For two neighbours the smallest of their four times must not lie in the overlap, so a smallest cut has to come first and a smallest coat last. In the order of the two groups that is true for every pair, also for pieces far apart. So nothing is left to swap, and each other order can be turned into this one by swaps of neighbours that never make it later. Pieces with two equal times may go into either group.',
      use: 'Whenever everything passes two stations in the same order. Nobody knows a fast rule like this for three stations.',
      views: { pieces: PIECES, times: TIMES },
      *steps({ cut, paint }) {
        const n = cut.length, { front, back } = bestOrder(cut, paint), order = [...front, ...back], both = (list) => list.flatMap((i) => [[0, i], [1, i]])
        const pieces = (tone = {}) => ({ rows: [cut, paint], left: ['cut', 'paint'], top: named(range(0, n)), tone })
        yield { at: 'front', say: front.length ? `${words(named([...front].sort((a, b) => a - b)))} ${front.length > 1 ? 'are' : 'is'} cut at least as fast as painted. ${front.length > 1 ? `They go first, the shortest cut in front: ${named(front).join(', ')}` : 'This one goes first'}.` : 'No piece is cut as fast as it is painted, so the first group is empty.', vars: {}, pieces: pieces({ good: both(front) }), times: { bars: [], row: [] } }
        yield { at: 'back', say: back.length ? `${words(named([...back].sort((a, b) => a - b)))} ${back.length > 1 ? 'take' : 'takes'} longer on the saw. ${back.length > 1 ? `They go last, the longest paint in front: ${named(back).join(', ')}` : 'This one goes last'}.` : 'No piece takes longer on the saw, so the second group is empty.', vars: {}, pieces: pieces({ good: both(front), pair: both(back) }) }
        let sawn = 0, done = 0
        for (const [k, i] of order.entries()) {
          const ready = done
          sawn += cut[i]; done = Math.max(done, sawn) + paint[i]
          const { bars, row } = plan(cut, paint, order.slice(0, k + 1))
          yield {
            at: ['saw', 'booth'],
            say: `${NAMES[i]} is cut at minute ${sawn}. ${sawn > ready ? `The booth ${k ? `is free since ${ready} and waits` : 'waits until then'}` : sawn === ready ? 'The booth gets free at that moment' : `The booth is busy until ${ready}, so ${NAMES[i]} waits`}. ${NAMES[i]} is ready at ${done}.`,
            vars: { sawn, done }, pieces: pieces({ now: both([i]), gone: both(order.slice(0, k)) }), times: { bars, row, tone: { now: [2 * k, 2 * k + 1] } },
          }
        }
        const { bars, row } = plan(cut, paint, order)
        yield { at: 'end', say: `The last piece is ready after ${minutes(done)}, and no other order is faster.`, vars: { sawn, done }, pieces: pieces(), times: { bars, row, tone: { good: [bars.length - 1] } } }
        return done
      },
      code: {
        python: `
def earliest_end(cut, paint):
    pieces = range(len(cut))
    front = [i for i in pieces if cut[i] <= paint[i]]  #@ front
    front.sort(key=lambda i: cut[i])                   #@ front
    back = [i for i in pieces if cut[i] > paint[i]]    #@ back
    back.sort(key=lambda i: -paint[i])                 #@ back
    sawn = done = 0
    for i in front + back:
        sawn += cut[i]                                 #@ saw
        done = max(done, sawn) + paint[i]              #@ booth
    return done                                        #@ end
`,
        js: `
function earliestEnd(cut, paint) {
  const front = [], back = [];
  for (let i = 0; i < cut.length; i++) {               //@ front back
    (cut[i] <= paint[i] ? front : back).push(i);       //@ front back
  }
  front.sort((x, y) => cut[x] - cut[y]);               //@ front
  back.sort((x, y) => paint[y] - paint[x]);            //@ back
  let sawn = 0, done = 0;
  for (const i of [...front, ...back]) {
    sawn += cut[i];                                    //@ saw
    done = Math.max(done, sawn) + paint[i];            //@ booth
  }
  return done;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long earliestEnd(int[] cut, int[] paint) {
    List<Integer> front = new ArrayList<>(), back = new ArrayList<>();
    for (int i = 0; i < cut.length; i++) {             //@ front back
      (cut[i] <= paint[i] ? front : back).add(i);      //@ front back
    }
    front.sort((x, y) -> cut[x] - cut[y]);             //@ front
    back.sort((x, y) -> paint[y] - paint[x]);          //@ back
    front.addAll(back);
    long sawn = 0, done = 0;
    for (int i : front) {
      sawn += cut[i];                                  //@ saw
      done = Math.max(done, sawn) + paint[i];          //@ booth
    }
    return done;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long earliestEnd(const vector<int>& cut, const vector<int>& paint) {
  vector<int> front, back;
  for (int i = 0; i < (int)cut.size(); i++) {          //@ front back
    (cut[i] <= paint[i] ? front : back).push_back(i);  //@ front back
  }
  sort(front.begin(), front.end(), [&](int x, int y) { return cut[x] < cut[y]; });     //@ front
  sort(back.begin(), back.end(), [&](int x, int y) { return paint[x] > paint[y]; });   //@ back
  front.insert(front.end(), back.begin(), back.end());
  long long sawn = 0, done = 0;
  for (int i : front) {
    sawn += cut[i];                                    //@ saw
    done = max(done, sawn) + paint[i];                 //@ booth
  }
  return done;                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Sorts by both times together',
      js: `
function earliestEnd(cut, paint) {
  const order = cut.map((_, i) => i).sort((x, y) => cut[x] + paint[x] - cut[y] - paint[y]);
  let sawn = 0, done = 0;
  for (const i of order) {
    sawn += cut[i];
    done = Math.max(done, sawn) + paint[i];
  }
  return done;
}
`,
    },
    {
      name: 'Sorts by the time on the saw',
      js: `
function earliestEnd(cut, paint) {
  const order = cut.map((_, i) => i).sort((x, y) => cut[x] - cut[y]);
  let sawn = 0, done = 0;
  for (const i of order) {
    sawn += cut[i];
    done = Math.max(done, sawn) + paint[i];
  }
  return done;
}
`,
    },
    {
      name: 'Sorts by the time in the booth',
      js: `
function earliestEnd(cut, paint) {
  const order = cut.map((_, i) => i).sort((x, y) => paint[y] - paint[x]);
  let sawn = 0, done = 0;
  for (const i of order) {
    sawn += cut[i];
    done = Math.max(done, sawn) + paint[i];
  }
  return done;
}
`,
    },
    {
      name: 'Sorts by the difference of the two times',
      js: `
function earliestEnd(cut, paint) {
  const order = cut.map((_, i) => i).sort((x, y) => (paint[y] - cut[y]) - (paint[x] - cut[x]));
  let sawn = 0, done = 0;
  for (const i of order) {
    sawn += cut[i];
    done = Math.max(done, sawn) + paint[i];
  }
  return done;
}
`,
    },
    {
      name: 'Takes the busier machine and one short time',
      js: `
function earliestEnd(cut, paint) {
  let sawing = 0, painting = 0, shortCut = Infinity, shortPaint = Infinity;
  for (let i = 0; i < cut.length; i++) {
    sawing += cut[i];
    painting += paint[i];
    shortCut = Math.min(shortCut, cut[i]);
    shortPaint = Math.min(shortPaint, paint[i]);
  }
  return Math.max(sawing + shortPaint, painting + shortCut);
}
`,
    },
    {
      name: 'Puts the last group the wrong way round',
      js: `
function earliestEnd(cut, paint) {
  const all = cut.map((_, i) => i);
  const front = all.filter((i) => cut[i] <= paint[i]).sort((x, y) => cut[x] - cut[y]);
  const back = all.filter((i) => cut[i] > paint[i]).sort((x, y) => paint[x] - paint[y]);
  let sawn = 0, done = 0;
  for (const i of [...front, ...back]) {
    sawn += cut[i];
    done = Math.max(done, sawn) + paint[i];
  }
  return done;
}
`,
    },
    {
      name: 'Compares two pieces with one formula',
      js: `
function earliestEnd(cut, paint) {
  const order = cut.map((_, i) => i);
  order.sort((x, y) => Math.min(cut[x], paint[y]) - Math.min(cut[y], paint[x]));
  let sawn = 0, done = 0;
  for (const i of order) {
    sawn += cut[i];
    done = Math.max(done, sawn) + paint[i];
  }
  return done;
}
`,
    },
  ],
  mistakes: [
    { title: 'Short pieces first', text: 'That is right when people wait in front of one machine. Here only the end of the last piece counts, and a short coat of paint in the middle lets the booth run dry.', wrong: 'Sorts by both times together', shows: { cut: [4, 4, 5], paint: [7, 3, 7] } },
    { title: 'Only looking at one machine', text: 'Short cuts first is half of the rule. A piece with a short cut and an even shorter coat belongs to the end all the same, because its coat is the time nobody should have to wait for.', wrong: 'Sorts by the time on the saw', shows: { cut: [7, 2], paint: [6, 1] } },
    { title: 'Going by the difference', text: 'Paint minus cut puts the two groups in the right places, and for many inputs the end is right as well. But inside a group only one of the two times counts, not how far they lie apart.', wrong: 'Sorts by the difference of the two times', shows: { cut: [5, 7], paint: [3, 4] } },
    { title: 'A comparison that goes round in a circle', text: 'The smaller one of `cut[x]` and `paint[y]` against the smaller one of `cut[y]` and `paint[x]` is right for two pieces. With equal times it says that A equals B and B equals C, although C has to come before A. A sort function may then return any order, and Java may even stop with an error. Two groups avoid that.', wrong: 'Compares two pieces with one formula', shows: { cut: [3, 1, 1], paint: [3, 1, 4] } },
  ],
  questions: [
    { q: 'Could it help if the booth takes the pieces in another order than the saw?', a: 'No. If the booth paints X before Y, but the saw cut Y before X, let the saw swap neighbours until both agree. X is ready earlier then, and Y is still cut before the booth gets to it.' },
    { q: 'What about three machines?', a: 'There is no fast rule that always works, and it is believed that none exists. Only if no time on the middle machine is longer than the shortest one on the first or on the last machine, two sums per piece lead back to this question. Otherwise people take good guesses, or search for a long time.' },
    { q: 'How long does the paint booth stand still?', a: 'The end minus all minutes of painting. In the first sample that is 31 − 29 = 2 minutes. The saw never stands still before its last piece.' },
    { q: 'Where does a piece with two equal times go?', a: 'Into either group. In the first one it stands behind the shorter cuts, in the second before the shorter coats. In both places the smallest time of each pair stays out of the overlap.' },
    { q: 'Is the best order the only one?', a: 'Mostly not. As soon as the booth has enough work waiting, pieces in the middle can be swapped without any change. That is why only the time is asked for.' },
  ],
  related: ['order-tasks-with-weights', 'shortest-total-waiting-time', 'courses-before-their-deadline', 'cheapest-way-to-share-jobs'],
}
