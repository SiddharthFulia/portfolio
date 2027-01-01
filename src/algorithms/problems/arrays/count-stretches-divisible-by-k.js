const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (x) => String(x).replace('-', '−')
const eggs = (n) => (n === 1 ? '1 egg' : `${n} eggs`)
// k places in a circle, place 0 on top, onwards clockwise
const ringOf = (k) => ({
  nodes: range(0, k),
  edges: k < 2 ? [] : range(0, k === 2 ? 1 : k).map((i) => [i, (i + 1) % k]),
  pos: range(0, k).map((i) => { const a = (2 * Math.PI * i) / k - Math.PI / 2; return [1.5 * Math.cos(a), Math.sin(a)] }),
})
// The lines of the ring that a walk of `steps` places from `place` runs along
const way = (k, place, steps) => (k < 2 ? [] : range(0, Math.min(k === 2 ? 1 : k, Math.abs(steps))).map((i) => (steps > 0 ? [(place + i) % k, (place + i + 1) % k] : [(place + k * 2 - i) % k, (place + k * 2 - i - 1) % k])))

export default {
  rank: 669,
  title: 'Count stretches whose sum is divisible by k',
  known: ['prefix sums with remainders'],
  also: ['subarray sums divisible by k', 'count subarrays with sum divisible by k', 'continuous subarray sum'],
  level: 'medium',
  sections: ['hashing', 'number-theory'],
  tags: ['prefix sums', 'remainders', 'counting'],
  topics: ['arrays', 'hash-tables'],
  about: 'Count the runs of neighbouring numbers whose sum leaves no remainder when it is divided by k.',

  task: [
    'A farm shop packs its eggs in boxes of `k`. `change[i]` says by how much the stock changed on day `i`: above 0 if the hens laid more eggs than were sold, below 0 if more were sold.',
    'A stretch is one or more neighbouring days. It fits if its changes add up to full boxes, with no single egg left over. In other words, the sum is divisible by `k`. A sum of 0 fits too, and so does a sum below 0, such as minus two boxes.',
    'Return how many stretches fit.',
  ],
  call: {
    name: 'countFittingStretches',
    takes: {
      change: { type: 'int[]', label: 'Change per day', min: -10000, max: 10000, least: 1, upTo: 20000, most: 8 },
      k: { type: 'int', label: 'Eggs in a box', min: 1, max: 10000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { change: [3, 1, -4, -2, 8, 8, -1], k: 6 }, out: 4, why: '3 + 1 − 4 = 0. Then −4 − 2 = −6, and −2 + 8 = 6. The fourth is 3 + 1 − 4 − 2 + 8 = 6, the first and the third joined.' },
    { in: { change: [5, 5, 5], k: 5 }, out: 6, why: 'Each day is a full box, so every stretch fits: three single days, two pairs and all three.' },
    { in: { change: [1, 1, -5, 2], k: 4 }, out: 1, why: '1 − 5 = −4 is one full box less. All four days make −1, and there one egg is missing.' },
    { in: { change: [2, 9], k: 7 }, out: 0, why: '2, 9 and 11 all leave a remainder when divided by 7.' },
  ],
  limits: [
    { is: '1 to 20,000 days', so: 'That makes up to 200,010,000 stretches. Testing them one by one takes seconds, one walk takes milliseconds.' },
    { is: 'Each change between -10,000 and 10,000', so: 'Remainders of negative numbers come up. Languages do not agree on what they are.' },
    { is: 'k from 1 to 10,000', so: 'There are only k remainders, so a plain list of k counters is small enough.' },
  ],
  hints: [
    'Add up the changes from the first day on, and write down the running total after each day. How do you get the sum of a stretch from two of these totals?',
    'The sum of a stretch is the difference of two totals. When is a difference divisible by `k`? Compare the remainders of the two totals.',
    'Two totals with the same remainder enclose a stretch that fits. So walk once, and ask each day how often its remainder has come up before. Remember the total 0 before the first day.',
  ],
  asks: {
    views: { change: { type: 'row', label: 'change per day' } },
    *steps({ change, k }) {
      const draw = (say, tone = {}, span) => ({ say, vars: { k }, change: { cells: change, tone, span: span ? { stretch: span } : {} } })
      yield draw('Six eggs fit into a box. For each day you know how many eggs were added or taken away.')
      yield draw('−2 + 8 = 6 is exactly one box. These two days fit.', { good: [3, 4] }, [3, 4])
      yield draw('3 + 1 − 4 = 0. No box, but no egg left over either. That fits.', { good: [0, 1, 2] }, [0, 2])
      yield draw('−4 − 2 = −6. One box less, and no single egg. That fits as well.', { good: [2, 3] }, [2, 3])
      yield draw('8 + 8 = 16 is two boxes and 4 eggs. Four are left over, so this stretch does not fit.', { bad: [4, 5] }, [4, 5])
      yield draw('3 + 1 − 4 − 2 + 8 = 6 fits too. Stretches may overlap.', { good: [0, 1, 2, 3, 4] }, [0, 4])
      yield draw('No other stretch fits. Asked for is only how many there are: 4.')
    },
  },
  hidden: [
    { name: 'One day, full boxes', in: { change: [12], k: 6 }, breaks: 'Code that forgets that the start on place 0 is a stop.', catches: ['Forgets that the start on place 0 is a stop'] },
    { name: 'One day, one egg too many', in: { change: [7], k: 6 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One box less', in: { change: [-6], k: 6 }, breaks: 'Code that counts only sums above zero.', catches: ['Forgets that the start on place 0 is a stop', 'Counts only sums above zero'] },
    { name: 'Boxes for a single egg', in: { change: [3, -7, 2, 5], k: 1 }, breaks: 'Code that notes only that the piece was there, not how often.', catches: ['Forgets that the start on place 0 is a stop', 'Counts only sums above zero', 'Notes only that the piece was there, not how often'] },
    { name: 'Nothing changes at all', in: { change: [0, 0, 0, 0], k: 3 }, breaks: 'Code that notes only that the piece was there, not how often.', catches: ['Forgets that the start on place 0 is a stop', 'Counts only sums above zero', 'Notes only that the piece was there, not how often'] },
    { name: 'All days below zero', in: { change: [-1, -2, -3, -4, -5], k: 5 }, breaks: 'Code that counts only sums above zero, or that forgets that the start on place 0 is a stop.', catches: ['Forgets that the start on place 0 is a stop', 'Counts only sums above zero', 'Notes only that the piece was there, not how often'] },
    { name: 'A total below zero meets one above', in: { change: [1, -3, 5, -2], k: 3 }, breaks: 'Code that takes the remainder as it comes, also below zero.', catches: ['Takes the remainder as it comes, also below zero', 'Forgets that the start on place 0 is a stop', 'Counts only sums above zero', 'Notes only that the piece was there, not how often'] },
    { name: 'The largest box', in: { change: [9999, 1, -10000, 10000, 5], k: 10000 }, breaks: 'Code that notes only that the piece was there, not how often.', catches: ['Forgets that the start on place 0 is a stop', 'Counts only sums above zero', 'Notes only that the piece was there, not how often'] },
    { name: 'As many days as places', in: { change: [1, 1, 1, 1, 1, 1, 1], k: 7 }, breaks: 'Code that forgets that the start on place 0 is a stop.', catches: ['Forgets that the start on place 0 is a stop'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Ways that are right but too slow. “Add up every stretch” runs out of time here in Python.', catches: ['every-stretch: python', 'Takes the remainder as it comes, also below zero', 'Forgets that the start on place 0 is a stop', 'Counts only sums above zero', 'Notes only that the piece was there, not how often'], near: ['every-stretch: js, cpp'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Add up every stretch” runs out of time here in Python.', catches: ['every-stretch: python', 'Forgets that the start on place 0 is a stop', 'Counts only sums above zero', 'Notes only that the piece was there, not how often'], near: ['every-stretch: cpp'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ change: n > 8 ? r.ints(n, -10000, 10000) : r.ints(n, -9, 9), k: n > 8 ? r.pick([6, 97, 1000, 10000]) : r.int(1, 8) }),
  worst: (n) => ({ change: Array(n).fill(0), k: 6 }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Add up every stretch',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n · (n + 1) / 2 stretches. Each one is the stretch before it plus one more day, so it costs one addition and one division.',
      idea: 'Take each day as the first one. From there go to the right, add one day after the other to a sum, and look each time whether `k` divides it. Go on after a hit: with a later day the sum can fit again.',
      right: 'A stretch is fixed by its first and its last day. The outer loop goes through all first days, the inner one through all last days that are not before it. So each stretch is tested once, and with its true sum.',
      use: 'For a few thousand days, and to check the answers of the faster way.',
      views: { change: { type: 'row', label: 'change per day' } },
      *steps({ change, k }) {
        let count = 0
        yield { at: 'begin', say: `Nothing is counted yet. A sum fits if ${k} divides it.`, vars: { k, count }, change: { cells: change } }
        for (let first = 0; first < change.length; first++) {
          let sum = 0
          for (let last = first; last < change.length; last++) {
            sum += change[last]
            const fits = sum % k === 0
            if (fits) count++
            const what = last === first ? `Begin on day ${first}: ${signed(sum)}` : `With day ${last} the sum is ${signed(sum)}`
            const rest = sum === 0 ? 'nothing is left over' : `${signed(sum / k)} times ${k}`
            yield {
              at: fits ? ['add', 'hit'] : 'add',
              say: `${what}. ${fits ? `That fits, ${rest}. Stretch number ${count}.` : `Not divisible by ${k}.`}`,
              vars: { count, sum },
              change: { cells: change, at: { last }, span: { stretch: [first, last] }, tone: { gone: range(0, first), [fits ? 'good' : 'now']: fits ? range(first, last + 1) : [last] } },
            }
          }
        }
        yield { at: 'end', say: `Every first day was tried with every last day. ${count} ${count === 1 ? 'stretch fits' : 'stretches fit'}.`, vars: { count }, change: { cells: change } }
        return count
      },
      code: {
        python: `
def count_fitting_stretches(change, k):
    count = 0                                #@ begin
    for first in range(len(change)):
        total = 0
        for last in range(first, len(change)):
            total += change[last]            #@ add
            if total % k == 0:               #@ add
                count += 1                   #@ hit
    return count                             #@ end
`,
        js: `
function countFittingStretches(change, k) {
  let count = 0;                                      //@ begin
  for (let first = 0; first < change.length; first++) {
    let sum = 0;
    for (let last = first; last < change.length; last++) {
      sum += change[last];                            //@ add
      if (sum % k === 0) {                            //@ add
        count++;                                      //@ hit
      }
    }
  }
  return count;                                       //@ end
}
`,
        java: `
class Solution {
  static int countFittingStretches(int[] change, int k) {
    int count = 0;                                      //@ begin
    for (int first = 0; first < change.length; first++) {
      int sum = 0;
      for (int last = first; last < change.length; last++) {
        sum += change[last];                            //@ add
        if (sum % k == 0) {                             //@ add
          count++;                                      //@ hit
        }
      }
    }
    return count;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countFittingStretches(const vector<int>& change, int k) {
  int n = change.size();
  int count = 0;                                //@ begin
  for (int first = 0; first < n; first++) {
    int sum = 0;
    for (int last = first; last < n; last++) {
      sum += change[last];                      //@ add
      if (sum % k == 0) {                       //@ add
        count++;                                //@ hit
      }
    }
  }
  return count;                                 //@ end
}
`,
      },
    },
    {
      id: 'walk-on-a-ring',
      name: 'Walk on a ring with k places',
      time: 'O(n + k)', space: 'O(k)',
      cost: 'One jump and one look at a counter per day, however far the jump goes. The k counters have to be set to 0 first.',
      idea: [
        'Full boxes do not matter, only the single eggs do. So draw a ring with the places 0 to k − 1 and put a piece on place 0. Each day it walks as many places as the stock changed: forwards for eggs that came, backwards for eggs that went.',
        'A full box is one round, and after a round the piece is back where it was. So when the piece comes to a place **for the second time**, it has walked full rounds only, and the days in between fit.',
        'That makes counting easy. Keep a counter for each place: how often did the piece stop here? Every earlier stop is the beginning of one fitting stretch that ends today.',
      ],
      right: 'The place after a day is the running total, less all full rounds. Two totals with the same place differ by full rounds only, so the days between them add up to a multiple of k. Totals with different places do not. So today’s fitting stretches and the earlier stops on today’s place belong together one to one. The start on place 0 is a stop too, for stretches that begin on the first day.',
      use: 'Always, unless the list is tiny. If k is far larger than the list, use a hash map in place of the k counters.',
      views: { change: { type: 'row', label: 'change per day' }, ring: { type: 'graph', label: 'the ring, with the stops on each place' }, places: { type: 'row', label: 'place after 0, 1, 2 … days' } },
      *steps({ change, k }) {
        const ring = ringOf(k), stops = Array(k).fill(0), places = [0]
        const notes = () => stops.map((s) => `${s}×`)
        stops[0] = 1
        let place = 0, count = 0
        yield { at: 'begin', say: 'The piece begins on place 0. That is its first stop, before any day has passed.', vars: { k, count, place }, change: { cells: change }, ring: { ...ring, notes: notes(), tone: { now: [0] } }, places: { cells: places, tone: { now: [0] } } }
        for (let day = 0; day < change.length; day++) {
          const step = change[day], from = place, rounds = Math.floor(Math.abs(step) / k)
          place = (((place + step) % k) + k) % k
          const seam = step < 0 && place > from && !rounds ? ` Behind 0 comes ${k - 1}.` : ''
          const along = step === 0 ? 'No change, the piece stays where it is' : `${eggs(Math.abs(step))} ${step > 0 ? 'more: walk forwards' : 'less: walk backwards'} from place ${from} to ${place}`
          const more = Math.abs(step) - rounds * k, round = rounds ? ` That is ${rounds === 1 ? 'one full round' : `${rounds} full rounds`}${more ? ` and ${more} more` : ''}.` : ''
          yield {
            at: 'walk', say: `${along}.${seam}${round}`, vars: { count, place },
            change: { cells: change, at: { day }, tone: { kept: range(0, day), now: [day] } },
            ring: { ...ring, notes: notes(), tone: { pair: [from], now: [place] }, paths: { now: way(k, from, step) } },
            places: { cells: [...places, place], tone: { now: [day + 1] } },
          }
          const before = range(0, day + 1).filter((i) => places[i] === place), hits = stops[place]
          count += hits
          stops[place]++
          places.push(place)
          const names = before.map((i) => (i === day ? `day ${day} alone` : `days ${i} to ${day}`))
          const which = names.length > 3 ? '' : `: ${names.join(', ').replace(/, ([^,]*)$/, ' and $1')}`
          yield {
            at: ['look', 'store'],
            say: hits ? `The piece stopped on ${place} ${['', 'once', 'twice'][hits] ?? `${hits} times`} before. So ${hits === 1 ? '1 fitting stretch ends' : `${hits} fitting stretches end`} here${which}.` : `The piece was never on ${place} before, so no fitting stretch ends here. Note the first stop.`,
            vars: { count, place },
            change: { cells: change, at: { day }, tone: hits ? { good: range(before.at(-1), day + 1) } : { kept: range(0, day + 1) }, span: hits ? { stretch: [before[0], day] } : {} },
            ring: { ...ring, notes: notes(), tone: { [hits ? 'good' : 'now']: [place] } },
            places: { cells: places, tone: hits ? { good: [...before, day + 1] } : { now: [day + 1] } },
          }
        }
        yield { at: 'end', say: `The walk is over. ${count} ${count === 1 ? 'stretch fits' : 'stretches fit'}.`, vars: { count, place }, change: { cells: change }, ring: { ...ring, notes: notes() }, places: { cells: places } }
        return count
      },
      code: {
        python: `
def count_fitting_stretches(change, k):
    stops = [0] * k                       #@ begin
    stops[0] = 1                          #@ begin
    place = count = 0
    for step in change:
        place = (place + step) % k        #@ walk
        count += stops[place]             #@ look
        stops[place] += 1                 #@ store
    return count                          #@ end
`,
        js: `
function countFittingStretches(change, k) {
  const stops = Array(k).fill(0);         //@ begin
  stops[0] = 1;                           //@ begin
  let place = 0, count = 0;
  for (const step of change) {
    place = (place + step) % k;           //@ walk
    if (place < 0) place += k;            //@ walk
    count += stops[place];                //@ look
    stops[place]++;                       //@ store
  }
  return count;                           //@ end
}
`,
        java: `
class Solution {
  static int countFittingStretches(int[] change, int k) {
    int[] stops = new int[k];             //@ begin
    stops[0] = 1;                         //@ begin
    int place = 0, count = 0;
    for (int step : change) {
      place = (place + step) % k;         //@ walk
      if (place < 0) place += k;          //@ walk
      count += stops[place];              //@ look
      stops[place]++;                     //@ store
    }
    return count;                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countFittingStretches(const vector<int>& change, int k) {
  vector<int> stops(k, 0);                //@ begin
  stops[0] = 1;                           //@ begin
  int place = 0, count = 0;
  for (int step : change) {
    place = (place + step) % k;           //@ walk
    if (place < 0) place += k;            //@ walk
    count += stops[place];                //@ look
    stops[place]++;                       //@ store
  }
  return count;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the remainder as it comes, also below zero',
      js: `
function countFittingStretches(change, k) {
  const stops = new Map([[0, 1]]);
  let total = 0, count = 0;
  for (const step of change) {
    total += step;
    const rest = total % k;
    count += stops.get(rest) ?? 0;
    stops.set(rest, (stops.get(rest) ?? 0) + 1);
  }
  return count;
}
`,
    },
    {
      name: 'Forgets that the start on place 0 is a stop',
      js: `
function countFittingStretches(change, k) {
  const stops = Array(k).fill(0);
  let place = 0, count = 0;
  for (const step of change) {
    place = (((place + step) % k) + k) % k;
    count += stops[place];
    stops[place]++;
  }
  return count;
}
`,
    },
    {
      name: 'Counts only sums above zero',
      js: `
function countFittingStretches(change, k) {
  let count = 0;
  for (let first = 0; first < change.length; first++) {
    let sum = 0;
    for (let last = first; last < change.length; last++) {
      sum += change[last];
      if (sum > 0 && sum % k === 0) count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Notes only that the piece was there, not how often',
      js: `
function countFittingStretches(change, k) {
  const been = Array(k).fill(false);
  been[0] = true;
  let place = 0, count = 0;
  for (const step of change) {
    place = (((place + step) % k) + k) % k;
    if (been[place]) count++;
    been[place] = true;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Remainders below zero', text: 'In JavaScript, Java and C++ `-2 % 6` is -2, in Python it is 4. Both name the same place of the ring, but as numbers they differ, and the two stops do not find each other. If the remainder is below 0, add `k` once.', wrong: 'Takes the remainder as it comes, also below zero', shows: { change: [4, -6], k: 6 } },
    { title: 'Leaving out the start', text: 'Before the first day the piece stands on place 0. Without this stop, all stretches that begin on the first day are missing.', wrong: 'Forgets that the start on place 0 is a stop', shows: { change: [2, 4], k: 6 } },
    { title: 'Only looking for full boxes above zero', text: 'A sum of 0 leaves nothing over, and a sum of −6 is one full box less. Both are divisible by 6.', wrong: 'Counts only sums above zero', shows: { change: [5, -5], k: 6 } },
    { title: 'Yes or no in place of a counter', text: 'If the piece was on a place twice before, two different stretches end today. A list that only says yes finds one of them.', wrong: 'Notes only that the piece was there, not how often', shows: { change: [6, 6], k: 6 } },
  ],
  questions: [
    { q: 'Can the answer be 0 for a long list?', a: 'No. With at least `k` days it is always 1 or more, whatever the numbers are. The piece makes at least k + 1 stops, the start included, but there are only k places. So two stops share a place, and the days between them fit.' },
    { q: 'Why does the first way need no care with negative remainders?', a: 'It only asks whether the remainder is 0, and all languages agree on that. Trouble begins when two remainders are compared with each other, such as -2 and 4 for boxes of 6.' },
    { q: 'Can I count after the walk is over?', a: 'Yes. A place with c stops gives one stretch for every pair of stops, and that is c · (c − 1) / 2 pairs. Add this up over all places. For three stops it is 3, for four it is 6.' },
    { q: 'How do I find the longest stretch that fits?', a: 'Note for each place the first day on which the piece stopped there, and never change the note. At every later stop, the days since then form the longest fitting stretch that ends today.' },
    { q: 'What if I look for a certain sum and not for multiples?', a: 'Then the line of totals is not bent to a ring. Keep the totals themselves in a hash map, and at each place look up the total minus the wanted sum.' },
  ],
  related: ['count-stretches-with-given-sum', 'remainder-of-sums-and-products', 'longest-stretch-with-as-many-zeros-as-ones'],
}
