const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const waffles = (n) => (n === 1 ? '1 waffle' : `${n} waffles`)
const nth = (k) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`
// Every waffle up to a moment as a bar in the line of its iron, with its number on this iron.
// One that is cut off by the end of the picture has no number
function plan(minutes, end) {
  const bars = [], row = [], done = []
  minutes.forEach((m, i) => {
    for (let n = 1; (n - 1) * m < end; n++) { bars.push([(n - 1) * m, Math.min(n * m, end), n * m > end ? '' : String(n)]); row.push(i); done.push(n * m) }
  })
  return { bars, row, done }
}

export default {
  rank: 721,
  title: 'Machines that make k pieces together',
  known: ['binary search on the answer'],
  also: ['minimum time to complete trips', 'factory machines', 'minimum time to produce k items', 'parallel machines'],
  level: 'medium',
  tags: ['binary search', 'heap', 'simulation'],
  topics: ['searching', 'heaps'],
  about: 'Several machines work side by side, each at its own speed. At which moment are k pieces ready? Guess the moment and count.',

  task: [
    'At a school fair several waffle irons stand side by side. Iron `i` needs `minutes[i]` minutes for one waffle. All of them start at minute 0, and as soon as a waffle is done, the same iron starts the next one.',
    'The class next door has ordered `wanted` waffles. Return the first minute at which at least that many are ready, counted over all irons. A waffle that is still in the iron does not count.',
  ],
  call: {
    name: 'readyAt',
    takes: {
      minutes: { type: 'int[]', label: 'Minutes per waffle', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 4 },
      wanted: { type: 'int', label: 'Waffles wanted', min: 1, max: 1000000, most: 12 },
    },
    gives: 'long',
  },
  examples: [
    { in: { minutes: [3, 5, 7], wanted: 7 }, out: 12, why: 'After 12 minutes the irons have made 4, 2 and 1 waffles, 7 in all. A minute earlier there were only 6.' },
    { in: { minutes: [4, 4], wanted: 3 }, out: 8, why: 'Both irons finish at the same moment. After 4 minutes there are 2 waffles, after 8 there are 4. There never are exactly 3.' },
    { in: { minutes: [6], wanted: 4 }, out: 24, why: 'One iron makes one waffle after the other: 4 times 6 minutes.' },
  ],
  limits: [
    { is: '1 to 100,000 irons', so: 'Counting what is ready at one moment takes one division per iron. That is cheap, as long as only a few moments are tried.' },
    { is: 'Up to 1,000,000 waffles', so: 'One waffle after the other can still be followed. With a billion of them that would take too long.' },
    { is: '1 to 1,000,000,000 minutes per waffle', so: 'The answer can be a million times a billion. That needs 64 bits, and nobody can try minute by minute.' },
  ],
  hints: [
    'Somebody tells you a moment, say minute 10. How many waffles has an iron made by then that needs 3 minutes for each?',
    'So for any moment you can count at once how many are ready, without following the irons from the start. Can this number get smaller later on?',
    'Up to some minute there are too few, from then on there are enough. Look for this border by halving. At the latest the fastest iron would have made all of them alone.',
  ],
  asks: {
    views: { irons: { type: 'intervals', label: 'what each iron does, waffle by waffle' } },
    *steps({ minutes }) {
      const { bars, row, done } = plan(minutes, 15), which = (f) => bars.map((_, j) => j).filter(f)
      const draw = (say, tone = {}, at, vars = {}) => ({ say, vars: { wanted: 7, ...vars }, irons: { bars, row, at: at === undefined ? {} : { minute: at }, tone } })
      yield draw('Three waffle irons need 3, 5 and 7 minutes for one waffle. All start at minute 0. Each bar is a waffle.')
      yield draw('They work side by side. After 7 minutes the first has made 2, the others 1 each.', { kept: which((j) => done[j] <= 7) }, 7)
      yield draw('At that moment the first iron is busy with its third waffle. It is not done, so it does not count.', { kept: which((j) => done[j] <= 7), bad: which((j) => row[j] === 0 && +bars[j][2] === 3) }, 7)
      yield draw('We want 7 waffles in all, no matter from which iron they come.', { pair: range(0, bars.length) })
      yield draw('At minute 12 there are 4 + 2 + 1 = 7, and before that there were fewer. Return 12.', { good: which((j) => done[j] <= 12) }, 12, { answer: 12 })
    },
  },
  hidden: [
    { name: 'One waffle', in: { minutes: [9, 4, 6], wanted: 1 }, breaks: 'Code that gives every iron the same number of waffles.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Gives every iron the same number of waffles'] },
    { name: 'One minute each', in: { minutes: [1, 1, 1], wanted: 10 }, breaks: 'Code that waits for a minute with exactly the wanted number.', catches: ['Waits for a minute with exactly the wanted number'] },
    { name: 'One fast iron among slow ones', in: { minutes: [1, 50, 60], wanted: 9 }, breaks: 'Code that counts waffles that are still in the iron.', catches: ['Counts waffles that are still in the iron', 'Gives every iron the same number of waffles'] },
    { name: 'All alike, not a full round', in: { minutes: [5, 5, 5, 5], wanted: 6 }, breaks: 'Code that divides the waffles by what all irons make in a minute.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Waits for a minute with exactly the wanted number'] },
    { name: 'All alike, exactly two rounds', in: { minutes: [5, 5, 5], wanted: 6 }, breaks: 'Code that waits for a minute with exactly the wanted number, or that counts waffles that are still in the iron.', catches: ['Counts waffles that are still in the iron', 'Waits for a minute with exactly the wanted number'] },
    { name: 'Two finish together', in: { minutes: [2, 3], wanted: 4 }, breaks: 'Code that divides the waffles by what all irons make in a minute, or that waits for a minute with exactly the wanted number.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Waits for a minute with exactly the wanted number'] },
    { name: 'One less than when two finish together', in: { minutes: [2, 3], wanted: 8 }, breaks: 'Code that gives every iron the same number of waffles, or that counts waffles that are still in the iron.', catches: ['Counts waffles that are still in the iron', 'Gives every iron the same number of waffles'] },
    { name: 'The first round is enough', in: { minutes: [6, 6, 9], wanted: 2 }, breaks: 'Code that gives every iron the same number of waffles, or that divides the waffles by what all irons make in a minute.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Gives every iron the same number of waffles'] },
    { name: 'Minutes with one, two and three digits', in: { minutes: [100, 10, 9], wanted: 1 }, breaks: 'Code that gives every iron the same number of waffles, or that divides the waffles by what all irons make in a minute.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Gives every iron the same number of waffles'] },
    { name: 'Too long for 32 bits', in: { minutes: [1000000000, 1000000000], wanted: 9 }, breaks: 'Code that waits for a minute with exactly the wanted number, or that counts waffles that are still in the iron.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Waits for a minute with exactly the wanted number'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that gives every iron the same number of waffles, or that waits for a minute with exactly the wanted number.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Waits for a minute with exactly the wanted number', 'Gives every iron the same number of waffles'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that divides the waffles by what all irons make in a minute, or that counts waffles that are still in the iron.', catches: ['Divides the waffles by what all irons make in a minute', 'Counts waffles that are still in the iron', 'Waits for a minute with exactly the wanted number'] },
  ],
  random(r, n) {
    if (!n) return { minutes: r.ints(r.int(1, 4), 1, r.pick([4, 9])), wanted: r.int(1, 12) }
    return { minutes: r.ints(n, 1, 1000000), wanted: r.int(n, 10 * n) }
  },
  // All irons equally slow: the moments reach furthest
  worst: (n) => ({ minutes: range(0, n).map((i) => 1000000000 - i), wanted: Math.min(1000000, 40 * n) }),

  approaches: [
    {
      id: 'waffle-after-waffle',
      name: 'Follow the irons, waffle after waffle',
      time: 'O((n + k) log n)', space: 'O(n)', growth: false,
      cost: 'k is the number of waffles wanted, n the number of irons. Each waffle takes the iron from the top of the heap and puts it back, which costs log n. Filling the heap at the start costs up to n log n more.',
      idea: [
        'For each iron keep the minute at which its next waffle will be done. The smallest of these minutes is the next thing that happens, so keep them in a heap with the smallest on top.',
        'Take the top iron: a waffle is ready. It starts the next one at once, so its minute moves on by its own time. The minute of the k-th waffle is the answer.',
      ],
      right: 'Every iron always stands in the heap with its next waffle. All its later ones come after that. So the smallest minute in the heap is the earliest of all waffles that are not done yet, and the waffles leave the heap in the order in which they get ready.',
      use: 'When only a few pieces are wanted, or when you need to know which machine makes which piece.',
      views: { irons: { type: 'intervals', label: 'ready waffles and the next ones' }, heap: { type: 'heap', label: 'when the next ones are done' } },
      *steps({ minutes, wanted }) {
        const n = minutes.length, heap = range(0, n).map((i) => [minutes[i], i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
        const bars = [], row = [], ready = [], made = Array(n).fill(0), next = Array(n)
        const start = (i) => { next[i] = bars.length; bars.push([made[i] * minutes[i], (made[i] + 1) * minutes[i], String(made[i] + 1)]); row.push(i) }
        range(0, n).forEach(start)
        const draw = (at, say, vars, tone, top = {}) => ({ at, say, vars: { wanted, ...vars }, irons: { bars, row, tone: { kept: ready, ...tone } }, heap: { cells: heap.map(([m]) => m), tone: top } })
        yield draw('begin', `All irons start. The heap holds the minute at which each one is done next. The earliest is on top: ${heap[0][0]}.`, { ready: 0 }, {}, { now: [0] })
        for (let count = 1; ; count++) {
          const [minute, i] = heap[0], bar = next[i]
          if (count === wanted) { yield draw('done', `Iron ${i} finishes at minute ${minute}, and that is the ${nth(count)} waffle. The answer is ${minute}.`, { ready: count, minute }, { good: [bar] }, { good: [0] }); return minute }
          ready.push(bar)
          made[i]++
          start(i)
          heap[0] = [minute + minutes[i], i]
          for (let q = 0; ;) {
            const less = (a, b) => heap[a][0] < heap[b][0] || (heap[a][0] === heap[b][0] && heap[a][1] < heap[b][1])
            let kid = 2 * q + 1
            if (kid + 1 < n && less(kid + 1, kid)) kid++
            if (kid >= n || !less(kid, q)) break
            ;[heap[q], heap[kid]] = [heap[kid], heap[q]]
            q = kid
          }
          yield draw('next', `Iron ${i} finishes at minute ${minute}: ${waffles(count)} ready. It starts the next one, done at minute ${minute} + ${minutes[i]} = ${minute + minutes[i]}.`, { ready: count, minute }, { now: [bar] }, { now: [heap.findIndex((h) => h[1] === i)] })
        }
      },
      code: {
        python: `
import heapq

def ready_at(minutes, wanted):
    heap = [(each, each) for each in minutes]   #@ begin
    heapq.heapify(heap)                       #@ begin
    for _ in range(wanted - 1):
        done, each = heap[0]
        heapq.heapreplace(heap, (done + each, each))   #@ next
    return heap[0][0]                         #@ done
`,
        js: `
function readyAt(minutes, wanted) {
  // From the smallest to the largest is a heap already
  const heap = [...minutes].sort((a, b) => a - b);   //@ begin
  const irons = heap.map((each) => ({ done: each, each }));   //@ begin
  for (let i = 1; i < wanted; i++) {
    irons[0].done += irons[0].each;           //@ next
    sink(irons);                              //@ next
  }
  return irons[0].done;                       //@ done
}

function sink(heap) {
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1].done < heap[child].done) child++;
    if (child >= heap.length || heap[child].done >= heap[i].done) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static long readyAt(int[] minutes, int wanted) {
    // Each entry: when the next one is done, minutes for each
    PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    for (int each : minutes) heap.add(new long[] {each, each});   //@ begin
    for (int i = 1; i < wanted; i++) {
      long[] iron = heap.poll();
      iron[0] += iron[1];                     //@ next
      heap.add(iron);                         //@ next
    }
    return heap.peek()[0];                    //@ done
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long readyAt(const vector<int>& minutes, int wanted) {
  // Each entry: when the next one is done, minutes for each
  using Iron = pair<long long, int>;
  priority_queue<Iron, vector<Iron>, greater<Iron>> heap;
  for (int each : minutes) heap.push({each, each});   //@ begin
  for (int i = 1; i < wanted; i++) {
    auto [done, each] = heap.top();
    heap.pop();
    heap.push({done + each, each});           //@ next
  }
  return heap.top().first;                    //@ done
}
`,
      },
    },
    {
      id: 'guess-the-moment',
      name: 'Guess the moment and count what is ready',
      time: 'O(n log T)', space: 'O(1)',
      cost: 'T is the time the fastest iron would need alone. Each guess takes one division per iron and halves the minutes that are left. T is at most a million times a billion, so 50 guesses are enough.',
      idea: [
        'Take any minute as a guess. An iron that needs 3 minutes has made 10 / 3 waffles by minute 10, rounded down: 3 are ready, the fourth is still inside. Add this up over all irons, and you know what is ready at that minute without following anything.',
        'Too few: the answer is later, so the guess becomes `lo`. Enough: it is this minute or an earlier one, so the guess becomes `hi`.',
        'Begin with minute 0 as `lo`, where nothing is ready, and as `hi` the minute at which the fastest iron alone would have made all of them. When the two are neighbours, `hi` is the answer.',
      ],
      right: 'Ready waffles do not disappear, so the number never falls as time goes on. All minutes up to some point have too few, all from there on have enough, and one count tells on which side a guess lies. `lo` always has too few and `hi` always enough. When no minute is left between them, `hi` is the first one with enough. It does not matter that the number may jump past the wanted one: “at least” still turns from no to yes once.',
      use: 'When it is hard to calculate the answer, but easy to check a guess. How many pieces are wanted hardly matters: ten times as many cost only three or four guesses more.',
      views: { irons: { type: 'intervals', label: 'the waffles of each iron, numbered' }, table: { type: 'grid', label: 'for each iron: whole waffles by then' } },
      *steps({ minutes, wanted }) {
        const n = minutes.length, fastest = Math.min(...minutes)
        let lo = 0, hi = fastest * wanted
        const { bars, row, done } = plan(minutes, hi), all = range(0, bars.length), top = range(0, n).map(String)
        const ready = (at) => all.filter((j) => done[j] <= at), inside = (at) => all.filter((j) => done[j] > at && bars[j][0] < at)
        const draw = (at, say, vars, moment, look, tone = {}, counts) => ({ at, say, vars: { wanted, lo, hi, ...vars }, irons: { bars, row, at: moment, tone: look }, table: { rows: [minutes, counts ?? Array(n).fill('')], top, left: ['minutes', 'ready'], tone } })
        const under = range(0, n).map((i) => [1, i])
        yield draw('begin', `Look for the first minute with ${waffles(wanted)}. lo: at minute 0 there are none. hi: ${n > 1 ? 'the fastest iron alone' : 'the iron'} needs ${wanted} · ${fastest} = ${hi}.`, {}, { lo, hi }, {})
        while (hi - lo > 1) {
          const guess = Math.floor((lo + hi) / 2), counts = minutes.map((m) => Math.floor(guess / m)), count = sum(counts), enough = count >= wanted
          yield draw('count', `Guess minute ${guess}. Whole waffles before the line count, those that are cut do not. ${n > 1 ? `${counts.join(' + ')} = ${count}` : `That makes ${count}`}.`, { guess, count }, { guess }, { kept: ready(guess), bad: inside(guess) }, { now: under }, counts)
          if (enough) hi = guess; else lo = guess
          yield draw(enough ? 'enough' : 'few', enough ? `${count} is at least ${wanted}, so later minutes have enough too. The first one is ${guess} or earlier: hi = ${hi}.` : `${count} is fewer than ${wanted}, and earlier there were no more. So the answer is later: lo = ${lo}.`, { guess, count }, { lo, hi }, { kept: ready(guess), ...(enough && { gone: all.filter((j) => bars[j][0] >= hi) }) }, { [enough ? 'good' : 'bad']: under }, counts)
        }
        yield draw('done', `At minute ${lo} there are too few, at minute ${hi} there are enough, and no minute lies between. The answer is ${hi}.`, {}, { lo, hi }, { good: ready(hi), gone: all.filter((j) => bars[j][0] >= hi) }, { good: under }, minutes.map((m) => Math.floor(hi / m)))
        return hi
      },
      code: {
        python: `
def ready_at(minutes, wanted):
    lo, hi = 0, min(minutes) * wanted         #@ begin
    while hi - lo > 1:
        guess = (lo + hi) // 2
        count = sum(guess // each for each in minutes)   #@ count
        if count >= wanted:
            hi = guess                        #@ enough
        else:
            lo = guess                        #@ few
    return hi                                 #@ done
`,
        js: `
function readyAt(minutes, wanted) {
  let fastest = minutes[0];
  for (const each of minutes) if (each < fastest) fastest = each;
  let lo = 0, hi = fastest * wanted;          //@ begin
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const each of minutes) {
      count += Math.floor(guess / each);      //@ count
    }
    if (count >= wanted) hi = guess;          //@ enough
    else lo = guess;                          //@ few
  }
  return hi;                                  //@ done
}
`,
        java: `
class Solution {
  static long readyAt(int[] minutes, int wanted) {
    int fastest = minutes[0];
    for (int each : minutes) fastest = Math.min(fastest, each);
    long lo = 0, hi = (long) fastest * wanted;   //@ begin
    while (hi - lo > 1) {
      long guess = (lo + hi) / 2;
      long count = 0;
      for (int each : minutes) count += guess / each;   //@ count
      if (count >= wanted) hi = guess;        //@ enough
      else lo = guess;                        //@ few
    }
    return hi;                                //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long readyAt(const vector<int>& minutes, int wanted) {
  long long fastest = *min_element(minutes.begin(), minutes.end());
  long long lo = 0, hi = fastest * wanted;    //@ begin
  while (hi - lo > 1) {
    long long guess = (lo + hi) / 2;
    long long count = 0;
    for (int each : minutes) count += guess / each;   //@ count
    if (count >= wanted) hi = guess;          //@ enough
    else lo = guess;                          //@ few
  }
  return hi;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides the waffles by what all irons make in a minute',
      js: `
function readyAt(minutes, wanted) {
  let perMinute = 0;
  for (const each of minutes) perMinute += 1 / each;
  return Math.ceil(wanted / perMinute - 1e-9);
}
`,
    },
    {
      name: 'Counts waffles that are still in the iron',
      js: `
function readyAt(minutes, wanted) {
  let lo = 0, hi = Math.min(...minutes) * wanted;
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const each of minutes) count += Math.ceil(guess / each);
    if (count >= wanted) hi = guess; else lo = guess;
  }
  return hi;
}
`,
    },
    {
      name: 'Waits for a minute with exactly the wanted number',
      js: `
function readyAt(minutes, wanted) {
  let lo = 1, hi = Math.min(...minutes) * wanted;
  while (lo <= hi) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (const each of minutes) count += Math.floor(guess / each);
    if (count === wanted) return guess;
    if (count > wanted) hi = guess - 1; else lo = guess + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Gives every iron the same number of waffles',
      js: `
function readyAt(minutes, wanted) {
  return Math.ceil(wanted / minutes.length) * Math.max(...minutes);
}
`,
    },
  ],
  mistakes: [
    { title: 'Calculating with an average speed', text: 'Irons with 3, 5 and 7 minutes make about 0.68 waffles a minute, so 7 of them would take 10.4 minutes. But at that moment every iron has a waffle inside that is not done, and three pieces of waffles do not make a whole one. The average only says before which moment it cannot be.', wrong: 'Divides the waffles by what all irons make in a minute', shows: { minutes: [3, 4], wanted: 4 } },
    { title: 'Rounding up instead of down', text: 'After 10 minutes an iron with 3 minutes per waffle has made 3, and the fourth is in the iron. Only finished ones count, so the division has to be rounded down.', wrong: 'Counts waffles that are still in the iron', shows: { minutes: [4, 6], wanted: 3 } },
    { title: 'Looking for exactly k', text: 'If several irons finish at the same moment, the number jumps, and the wanted one may never come up. And if it does, it may stay the same for several minutes, of which only the first is right. Ask for “at least k”, and go on until `lo` and `hi` are neighbours.', wrong: 'Waits for a minute with exactly the wanted number', shows: { minutes: [4, 4], wanted: 3 } },
    { title: 'Sharing the work evenly', text: 'A fast iron makes several waffles while a slow one makes its first. If everyone had to make the same number, the fast ones would stand idle in the end and wait for the slowest.', wrong: 'Gives every iron the same number of waffles', shows: { minutes: [1, 10], wanted: 4 } },
    { title: 'Beginning with too large a number', text: 'If `hi` were the slowest iron times k, a fast iron would seem to make up to 10 to the power of 15 waffles by then. Added up over 100,000 irons, that is too much even for 64 bits. With the fastest iron times k no iron is ever counted with more than k.' },
  ],
  questions: [
    { q: 'How is this different from the mill that has to finish in time?', a: 'There the piles are worked off one after the other, so times are added up and rounded up, and the speed is what you look for. Here all work at the same time, so pieces are added up and rounded down, and the moment is what you look for. Guessing and checking stays the same.' },
    { q: 'Is the answer always a minute at which a waffle gets ready?', a: 'Yes. The number of ready waffles only changes when one is done. The first minute with enough of them is such a change, although the search never looks for one.' },
    { q: 'Can I narrow down the range at the start?', a: 'Yes. The average speed gives a minute before which there cannot be enough, and it is off by less than one waffle per iron. A better start saves some guesses, but the halving is so quick that it hardly matters.' },
    { q: 'What if an iron has to cool down after some waffles?', a: 'Then the count for one iron changes, and nothing else. Work out how many whole rounds with a pause fit into the guessed time, and add what the last, broken round gives.' },
    { q: 'Which iron makes the last waffle?', a: 'Every iron whose minutes divide the answer without a remainder finishes one at that moment. There can be several of them, and then more waffles may be ready than were wanted.' },
  ],
  related: ['slowest-rate-that-finishes-in-time', 'k-th-smallest-in-a-sorted-grid', 'which-server-takes-the-task', 'split-a-list-so-the-largest-part-is-small'],
}
