const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const runners = (n) => (n === 1 ? '1 runner' : `${n} runners`)
const wantedBefore = (step) => (step > 0 ? `${step} less` : step ? `${-step} more` : 'the same')

export default {
  rank: 338,
  title: 'Longest selection with a fixed step',
  also: ['longest arithmetic subsequence of given difference'],
  level: 'easy',
  sections: ['hashing'],
  tags: ['dynamic programming', 'hash map'],
  topics: ['dp-lis', 'hash-tables'],
  about: 'Runners pass by with numbers on their shirts. Pick as many as you can so that each number is the last one plus a fixed step.',

  task: [
    'You stand at the edge of a city run with a camera. `numbers` lists the shirt numbers in the order in which the runners pass you. You want a series of pictures in which each number is exactly `step` more than the one in the picture before.',
    'You may let runners pass without a picture, but nobody comes back. Return how many pictures the longest series has. `step` can be negative, then the numbers go down, or 0, then all are the same. The same number can appear on several shirts.',
  ],
  call: {
    name: 'longestSeries',
    takes: {
      numbers: { type: 'int[]', label: 'Shirt numbers in order', min: 0, max: 100000, least: 1, upTo: 20000, most: 9 },
      step: { type: 'int', label: 'Step', min: -1000, max: 1000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { numbers: [4, 1, 6, 3, 8, 4, 5, 7, 9], step: 2 }, out: 5, why: '1, 3, 5, 7, 9. The series 4, 6, 8 begins earlier but ends with three pictures.' },
    { in: { numbers: [9, 7, 2, 6, 3, 5], step: -3 }, out: 3, why: '9, 6, 3. With a negative step each number is 3 less than the last one.' },
    { in: { numbers: [5, 2, 5, 5, 1], step: 0 }, out: 3, why: 'With step 0 all numbers in the series are equal, and the 5 passes three times.' },
  ],
  limits: [
    { is: '1 to 20,000 runners', so: 'Comparing each runner with all earlier ones takes about 200 million steps. That works, but it can be done with 20,000.' },
    { is: 'Shirt numbers from 0 to 100,000, a step from -1,000 to 1,000', so: 'The number you look for, x - step, can be below 0 or above 100,000. A list with one place for each number has to allow for that.' },
  ],
  hints: [
    'A runner with the number 7 passes, and the step is 2. Which number must the picture before have shown?',
    'For each runner write down how long the longest series is that ends there. Whose entry do you need for that?',
    'Among all earlier runners only those with one certain number matter. Can you find out about them without looking through the whole row?',
  ],
  asks: {
    views: { numbers: { type: 'row', label: 'shirt numbers, in the order they pass', index: false } },
    *steps({ numbers }) {
      const draw = (say, tone = {}) => ({ say, numbers: { cells: numbers, tone } })
      yield draw('Nine runners pass from left to right. The step is 2: each picture has to show a number that is 2 more than the last one.')
      yield draw('4, 6, 8 is such a series. Runners in between may pass without a picture.', { pair: [0, 2, 4] })
      yield draw('After the 8 a 10 would have to come. There is none, so this series ends with 3 pictures.', { pair: [0, 2, 4], gone: range(5, 9) })
      yield draw('4 and then 5 is not allowed. The step has to be 2 exactly.', { bad: [5, 6] })
      yield draw('1, 3, 5, 7, 9 has 5 pictures. There is no longer one, so return 5.', { good: [1, 3, 6, 7, 8] })
    },
  },
  cases: [
    { name: 'One runner', in: { numbers: [7], step: 3 } },
    { name: 'Nobody fits', in: { numbers: [1, 2, 3, 4], step: 5 } },
    { name: 'Everybody fits', in: { numbers: [3, 6, 9, 12, 15], step: 3 } },
    { name: 'The right numbers in the wrong order', in: { numbers: [8, 6, 4, 2], step: 2 } },
    { name: 'The same number twice in between', in: { numbers: [1, 2, 2, 3, 3, 4], step: 1 } },
    { name: 'A second start further back', in: { numbers: [2, 3, 1, 2, 3, 4], step: 1 } },
    { name: 'The first number comes last', in: { numbers: [5, 0, 3, 1], step: 4 } },
    { name: 'Down to zero', in: { numbers: [1000, 40, 0, 20], step: -1000 } },
    { name: 'A step of a thousand', in: { numbers: [500, 1500, 700, 2500], step: 1000 } },
    { name: 'All equal and step 0', in: { numbers: [6, 6, 6, 6], step: 0 } },
    { name: 'Downwards by a thousand', in: { numbers: [100000, 99000, 98000], step: -1000 } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    if (!n) return { numbers: r.ints(r.int(1, 9), 0, r.pick([5, 8, 12])), step: r.pick([-2, -1, 0, 1, 1, 2, 3]) }
    const step = r.pick([-7, 1, 3])
    return { numbers: range(0, n).map(() => r.int(0, r.pick([200, 100000]))), step }
  },
  worst: (n) => ({ numbers: range(0, n).map((i) => i * 5), step: 5 }),

  approaches: [
    {
      id: 'follow-each-start',
      name: 'Follow the series from each runner',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each runner on, the whole row behind is walked through once. For 20,000 runners that is about 200 million steps.',
      idea: [
        'Let each runner be the first picture once. Then it is clear which number has to come next. Wait for it, take the picture, and wait for the next number.',
        'Always take the first one that fits. It never pays to wait for a later runner with the same number: whoever can follow the later one can follow the earlier one as well.',
      ],
      right: 'The longest series begins with some runner, and all of them are tried. From then on every number is fixed, and only the moment is open. If you take each number as early as possible, more of the row is left than with any other choice, so nothing that could follow is missed.',
      use: 'When there is no memory to spare, or as a check for the faster way.',
      views: { numbers: { type: 'row', label: 'shirt numbers', index: false } },
      *steps({ numbers, step }) {
        const n = numbers.length, reached = numbers.map(() => 0)
        let best = 0
        yield { at: 'begin', say: `Which number has to come next? Once the first picture is chosen, that is always clear: the last number ${step < 0 ? `- ${-step}` : `+ ${step}`}. So try each runner as the first one.`, vars: { best }, numbers: { cells: numbers } }
        for (let i = 0; i < n; i++) {
          const taken = [i]
          let next = numbers[i] + step
          for (let j = i + 1; j < n; j++) if (numbers[j] === next) { taken.push(j); next += step }
          const more = taken.length > best
          best = Math.max(best, taken.length)
          taken.forEach((k) => { reached[k]++ })
          yield { at: ['begin', ...(taken.length > 1 ? ['fits'] : []), 'keep'], say: `Begin with ${numbers[i]}${i && numbers.indexOf(numbers[i]) < i ? ', the later one' : ''}: ${taken.map((k) => numbers[k]).join(', ')}, then no ${next} passes any more. ${runners(taken.length)}, ${more ? 'the most so far' : `the most stays ${best}`}.`, vars: { i, wanted: next, best }, numbers: { cells: numbers, tone: { gone: range(0, i), [more ? 'good' : 'pair']: taken } } }
        }
        const often = Math.max(...reached)
        yield { at: 'end', say: `The longest series has ${best}.${often > 2 ? ` The runner with the ${numbers[reached.indexOf(often)]} was reached from ${often} starts, and the row behind was searched again each time.` : ''}`, vars: { best }, numbers: { cells: numbers, tone: often > 2 ? { now: [reached.indexOf(often)] } : {} } }
        return best
      },
      code: {
        python: `
def longest_series(numbers, step):
    best = 0
    for i in range(len(numbers)):                    #@ begin
        wanted = numbers[i] + step                   #@ begin
        length = 1                                   #@ begin
        for j in range(i + 1, len(numbers)):
            if numbers[j] == wanted:                 #@ fits
                length += 1                          #@ fits
                wanted += step                       #@ fits
        best = max(best, length)                     #@ keep
    return best                                      #@ end
`,
        js: `
function longestSeries(numbers, step) {
  let best = 0;
  for (let i = 0; i < numbers.length; i++) {         //@ begin
    let wanted = numbers[i] + step;                  //@ begin
    let length = 1;                                  //@ begin
    for (let j = i + 1; j < numbers.length; j++) {
      if (numbers[j] === wanted) {                   //@ fits
        length++;                                    //@ fits
        wanted += step;                              //@ fits
      }
    }
    best = Math.max(best, length);                   //@ keep
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestSeries(int[] numbers, int step) {
    int best = 0;
    for (int i = 0; i < numbers.length; i++) {       //@ begin
      int wanted = numbers[i] + step;                //@ begin
      int length = 1;                                //@ begin
      for (int j = i + 1; j < numbers.length; j++) {
        if (numbers[j] == wanted) {                  //@ fits
          length++;                                  //@ fits
          wanted += step;                            //@ fits
        }
      }
      best = Math.max(best, length);                 //@ keep
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestSeries(const vector<int>& numbers, int step) {
  int best = 0;
  for (size_t i = 0; i < numbers.size(); i++) {      //@ begin
    int wanted = numbers[i] + step;                  //@ begin
    int length = 1;                                  //@ begin
    for (size_t j = i + 1; j < numbers.size(); j++) {
      if (numbers[j] == wanted) {                    //@ fits
        length++;                                    //@ fits
        wanted += step;                              //@ fits
      }
    }
    best = max(best, length);                        //@ keep
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'one-entry-for-each-number',
      name: 'One entry for each number',
      time: 'O(n)', space: 'O(n)',
      cost: 'One look and one entry in a map for each runner. The map holds at most as many numbers as there are runners.',
      idea: [
        'Turn it round and ask for the end instead of the start: how long is the longest series so far that ends with the number x? Keep the answer in a map: `ends[x]`.',
        'A runner with the number x can only follow a picture of x - step. So look up `ends[x - step]`, or 0 if this number has not passed, and add 1. That is the new `ends[x]`. The largest entry ever written is the answer.',
      ],
      right: 'The entry for x - step was made only from runners who have already passed, so the order is right. An old `ends[x]` may be overwritten: the entry for x - step never gets smaller, so the new series with x is at least as long as the old one, and later runners can follow both. So one entry for each number is enough, no matter how often it passes.',
      use: 'The usual answer. It also works while the runners are still passing, because nobody is looked at twice.',
      views: { numbers: { type: 'row', label: 'shirt numbers', index: false }, ends: { type: 'map', label: 'longest series that ends with this number' } },
      *steps({ numbers, step }) {
        const ends = new Map(), n = numbers.length
        let best = 0
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars: { ...vars, best }, numbers: { cells: numbers, tone }, ends: { pairs: [...ends], tone: look } })
        yield draw('start', `An entry says how long the longest series is that ends with this number. A new runner needs only one of them, because the number before has to be ${wantedBefore(step)}.`, {})
        for (let i = 0; i < n; i++) {
          const x = numbers[i], before = x - step, had = ends.get(before) ?? 0, old = ends.get(x), length = had + 1, more = length > best
          ends.set(x, length)
          best = Math.max(best, length)
          const first = had ? `The entry of ${before} is ${had}, one more makes ${length}.` : `No ${before} has passed yet, so this can only be a first picture: 1.`
          const second = old === undefined || (step === 0) ? '' : old === length ? ` The entry of ${x} was ${old} and stays.` : ` The entry of ${x} was ${old}, now it is longer.`
          yield draw(['look', 'write', ...(more ? ['keep'] : [])], `${x} passes. ${first}${second}`, { x, before }, { now: [i], gone: range(0, i) }, { ...(had && step && { pair: [before] }), good: [x] })
        }
        const last = [...ends].find(([, l]) => l === best)[0], series = range(0, best).map((k) => last - k * step).reverse()
        yield draw('end', `The largest entry is ${best}. It stands at ${last}, and with the step you get the whole series: ${spoken(series)}.`, {}, {}, { good: step ? series : [last] })
        return best
      },
      code: {
        python: `
def longest_series(numbers, step):
    ends = {}                                        #@ start
    best = 0                                         #@ start
    for x in numbers:
        length = ends.get(x - step, 0) + 1           #@ look
        ends[x] = length                             #@ write
        best = max(best, length)                     #@ keep
    return best                                      #@ end
`,
        js: `
function longestSeries(numbers, step) {
  const ends = new Map();                            //@ start
  let best = 0;                                      //@ start
  for (const x of numbers) {
    const length = (ends.get(x - step) ?? 0) + 1;    //@ look
    ends.set(x, length);                             //@ write
    best = Math.max(best, length);                   //@ keep
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int longestSeries(int[] numbers, int step) {
    Map<Integer, Integer> ends = new HashMap<>();    //@ start
    int best = 0;                                    //@ start
    for (int x : numbers) {
      int length = ends.getOrDefault(x - step, 0) + 1;   //@ look
      ends.put(x, length);                           //@ write
      best = Math.max(best, length);                 //@ keep
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int longestSeries(const vector<int>& numbers, int step) {
  unordered_map<int, int> ends;                      //@ start
  int best = 0;                                      //@ start
  for (int x : numbers) {
    auto before = ends.find(x - step);               //@ look
    int length = before == ends.end() ? 1 : before->second + 1;   //@ look
    ends[x] = length;                                //@ write
    best = max(best, length);                        //@ keep
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Follows only the series that begins with the first runner',
      js: `
function longestSeries(numbers, step) {
  let wanted = numbers[0], length = 0;
  for (const x of numbers) if (x === wanted) { length++; wanted += step; }
  return length;
}
`,
    },
    {
      name: 'Allows no runner in between',
      js: `
function longestSeries(numbers, step) {
  let best = 1, length = 1;
  for (let i = 1; i < numbers.length; i++) {
    length = numbers[i] - numbers[i - 1] === step ? length + 1 : 1;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets that the runners have an order',
      js: `
function longestSeries(numbers, step) {
  if (step === 0) return Math.max(...numbers.map((x) => numbers.filter((y) => y === x).length));
  const there = new Set(numbers);
  let best = 0;
  for (const x of there) {
    if (there.has(x - step)) continue;
    let length = 0;
    while (there.has(x + length * step)) length++;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the difference in both directions',
      js: `
function longestSeries(numbers, step) {
  const ends = new Map();
  let best = 0;
  for (const x of numbers) {
    const length = Math.max(ends.get(x - step) ?? 0, ends.get(x + step) ?? 0) + 1;
    ends.set(x, length);
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with the first runner only', text: 'The longest series can begin with anybody. With the map you need not choose: every runner may begin a series, and the entries sort it out.', wrong: 'Follows only the series that begins with the first runner', shows: { numbers: [9, 1, 2, 3], step: 1 } },
    { title: 'Looking only at the runner just before', text: 'The one you need may have passed long ago. That is why the entries are looked up by number and not by place.', wrong: 'Allows no runner in between', shows: { numbers: [1, 8, 2], step: 1 } },
    { title: 'Putting all numbers into a set first', text: 'Then the order is lost, and 8, 6, 4, 2 looks like a series with the step 2. Read and write in the same walk, so the map only knows who has passed.', wrong: 'Forgets that the runners have an order', shows: { numbers: [8, 6, 4, 2], step: 2 } },
    { title: 'Ignoring the sign of the step', text: 'With the step 2 the number before is x - 2, and only that. If the step is -2, the same formula gives x + 2, so no special case is needed.', wrong: 'Takes the difference in both directions', shows: { numbers: [5, 3], step: 2 } },
    { title: 'Using a list with one place for each number', text: 'It is quick, but x - step can lie outside: with x = 0 and step 4 it asks for place -4. In Python that quietly reads from the end of the list. Shift all places or use a map.' },
  ],
  questions: [
    { q: 'Why is this O(n) when the longest rising selection takes O(n log n)?', a: 'There every smaller number may stand before the new one, so the best of many has to be searched for. Here it is exactly one number, and one look into the map is enough.' },
    { q: 'Can an entry get shorter when it is overwritten?', a: 'No. It is always the entry of x - step plus 1, and that one can only have grown since. With step 0 it is its own entry, and that grows by 1 each time.' },
    { q: 'What if the step is not given and I may choose it?', a: 'Then the step has to be part of the entry: how long is the longest series that ends here with step d? For each pair of runners there is one step, so that makes n² entries in the worst case.' },
    { q: 'How do I find out which runners were in the series?', a: 'The numbers follow from the last one and the step. For the places, also remember for each number where it passed last. When x passes, first note beside this runner where x - step passed last, and only then update the place of x. At the end follow these notes back from the runner where the longest series ended.' },
  ],
  related: ['longest-increasing-subsequence', 'longest-rising-stretch'],
}
