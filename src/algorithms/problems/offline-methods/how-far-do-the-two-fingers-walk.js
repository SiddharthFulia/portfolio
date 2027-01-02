const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const steps = (k) => (k === 1 ? '1 step' : `${k} steps`)
const bars = (stretches) => ({ bars: stretches.map(([first, last], i) => [first, last, String(i)]), row: stretches.map((_, i) => i) })
// How far a finger walks that visits these places in turn, without any subtraction of neighbours: count for each gap how often it is crossed
function crossed(places) {
  const sorted = [...new Set([0, ...places])].sort((a, b) => a - b), rank = new Map(sorted.map((x, i) => [x, i])), change = Array(sorted.length + 1).fill(0)
  places.forEach((to, i) => { const a = rank.get(i ? places[i - 1] : 0), b = rank.get(to); change[Math.min(a, b)]++; change[Math.max(a, b)]-- })
  let now = 0, total = 0
  for (let i = 0; i + 1 < sorted.length; i++) { now += change[i]; total += now * (sorted[i + 1] - sorted[i]) }
  return total
}

export default {
  rank: 29009,
  title: 'How far do the two fingers walk',
  known: ["Mo's algorithm"],
  also: ['cost of a query order', 'pointer movement of Mo', 'total pointer moves', 'sum of distances between ranges'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { 'offline-methods': 'square-root' },
  tags: ['offline queries', 'counting'],
  topics: ['arrays'],
  about: 'Two fingers show one stretch of a long paper strip after another. How many places do they walk in all, in the order given?',

  task: [
    'A weather station has printed one value a second on a paper strip, for more than thirty years. The places of the strip are numbered from 0. You show somebody a stretch of it by laying the left finger on its first place and the right finger on its last one. They may lie on the same place.',
    'At the beginning both fingers lie on place 0. Then you show the stretches `stretches[i] = [first, last]` one after the other, in the order of the list. From one stretch to the next each finger slides along the strip to its new place. Passing from one place to the next is one step, to the right as well as to the left.',
    'Return how many steps both fingers take together until the last stretch is shown.',
  ],
  call: {
    name: 'fingerSteps',
    takes: {
      stretches: { type: 'int[][]', label: 'Stretches: [first, last]', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 7 },
    },
    gives: 'long',
    valid({ stretches }) {
      for (const s of stretches) {
        if (s.length !== 2) return 'Stretches: each one needs two places, the first and the last.'
        if (s[0] > s[1]) return `Stretches: ${s[0]} to ${s[1]} ends before it begins.`
      }
    },
  },
  examples: [
    { in: { stretches: [[3, 5], [4, 9], [7, 8], [1, 4]] }, out: 27, why: 'To the first stretch the left finger walks 3 steps and the right one 5, which makes 8. Then it is 1 + 4 = 5, then 3 + 1 = 4, and back to the last one 6 + 4 = 10. Together that is 27.' },
    { in: { stretches: [[1, 4], [3, 5], [4, 9], [7, 8]] }, out: 17, why: 'The same four stretches in another order: 5 + 3 + 5 + 4. Neither finger has to go far back now, and ten steps are saved.' },
  ],
  limits: [
    { is: '1 to 200,000 stretches', so: 'A few sums for each of them are done in no time.' },
    { is: 'Places from 0 to 1,000,000,000', so: 'One stretch can cost two billion steps. So do not take them one by one, and keep the sum in 64 bits.' },
  ],
  hints: [
    'Look at one finger only. It lies on place 9 and has to go to place 8, later from 8 to 4. How many steps is that, without counting them one by one?',
    'You need two numbers to remember where the fingers are. What are they before the first stretch?',
  ],
  asks: {
    views: { strip: { type: 'intervals', label: 'stretches, and where the fingers lie' }, walked: { type: 'row', label: 'steps to each stretch' } },
    *steps({ stretches }) {
      let left = 0, right = 0
      const walked = []
      yield { say: `${stretches.length} stretches to show. Both fingers begin on place 0.`, strip: { ...bars(stretches), at: { left, right } }, walked: { cells: [] } }
      for (const [first, last] of stretches.slice(0, 7)) {
        const i = walked.length, l = Math.abs(first - left), r = Math.abs(last - right)
        walked.push(l + r)
        yield { say: `Stretch ${i}: the left finger goes from ${left} to ${first}, the right one from ${right} to ${last}. That is ${steps(l + r)}.`, strip: { ...bars(stretches), tone: { now: [i], gone: range(0, i) }, at: { left: first, right: last } }, walked: { cells: [...walked], tone: { now: [i] } } }
        left = first; right = last
      }
    },
  },
  hidden: [
    { name: 'Nothing to walk', in: { stretches: [[0, 0]] }, breaks: 'Counting at least one step for each stretch. Both fingers lie on place 0 already.' },
    { name: 'A single place', in: { stretches: [[6, 6]] }, breaks: 'Starting to count at the first stretch. The way there from place 0 belongs to the answer, 6 steps for each finger.', catches: ['Begins at the first stretch', 'Adds the lengths of the stretches'] },
    { name: 'There and back', in: { stretches: [[5, 7], [0, 0]] }, breaks: 'Adding differences with their sign. The way back is as long as the way there and does not cancel it.', catches: ['Keeps the sign of the difference'] },
    { name: 'The left finger stays', in: { stretches: [[2, 9], [2, 3], [2, 8]] }, breaks: 'Following only the left finger. It walks 2 steps here, and the right one walks 20.', catches: ['Follows only the left finger'] },
    { name: 'Two ways of unequal length', in: { stretches: [[1, 8]] }, breaks: 'Taking the longer one of the two ways, as if time were asked. Every step counts, also when both fingers walk at once.', catches: ['Takes the longer one of the two ways'] },
    { name: 'The same stretch three times', in: { stretches: [[3, 8], [3, 8], [3, 8]] }, breaks: 'Measuring each stretch from place 0. The fingers stay where they are, so only the first one costs something.', catches: ['Goes back to the start each time'] },
    { name: 'The right finger jumps', size: 50, make: (r, n) => ({ stretches: range(0, n).map((i) => [0, i % 2 ? 1 : 1000000000]) }), want: ({ stretches: { length } }) => 1000000000 + (length - 1) * 999999999, breaks: 'A sum in 32 bits. No single way is too long for them, but the third one goes beyond.', catches: ['Adds up in 32 bits', 'Follows only the left finger', 'walk-place-by-place'] },
    { name: 'Largest size, always one further', size: 200000, make: (r, n) => ({ stretches: range(0, n).map((i) => [i, i + 10]) }), want: ({ stretches: { length } }) => 2 * length + 8, breaks: 'Adding the lengths of the stretches: each is 10 long, but next to each other they cost only 2 steps.', catches: ['Adds the lengths of the stretches', 'Goes back to the start each time'] },
    { name: 'Largest size, from end to end', size: 200000, make: (r, n) => ({ stretches: range(0, n).map((i) => (i % 2 ? [0, 0] : [1000000000, 1000000000])) }), want: ({ stretches: { length } }) => length * 2000000000, breaks: 'Walking place by place. That would be 400 trillion steps.', catches: ['walk-place-by-place', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', want: ({ stretches }) => crossed(stretches.map((s) => s[0])) + crossed(stretches.map((s) => s[1])), breaks: 'Walking place by place. Without any order the fingers cross about a third of the strip each time.', catches: ['walk-place-by-place', 'Takes the longer one of the two ways'] },
  ],
  random(r, size) {
    const far = size ? 1000000000 : r.pick([4, 9])
    return { stretches: r.list(size ?? r.int(1, 7), () => { const a = r.int(0, far), b = r.int(0, far); return [Math.min(a, b), Math.max(a, b)] }) }
  },
  worst: (n) => ({ stretches: range(0, n).map((i) => (i % 2 ? [0, 500] : [500, 1000])) }),

  approaches: [
    {
      id: 'walk-place-by-place',
      name: 'Walk place by place and count',
      time: 'O(n · m)', space: 'O(1)', growth: false,
      cost: 'For each of the n stretches a finger may cross all m places of the strip. With 200,000 stretches and a billion places that is up to 400 trillion steps.',
      idea: [
        'Do what the fingers do. Move the left one by one place towards the first place of the stretch and add 1, until it has arrived. Then do the same with the right one.',
        'Both stay where they are, and the next stretch goes on from there.',
      ],
      right: 'The fingers in the program lie on the same places as the real ones, before and after each stretch. Every single step adds 1, in both directions, so nothing is missed and nothing counts twice.',
      use: 'When something has to happen at each place on the way, for example when a value joins the stretch or leaves it.',
      views: { strip: { type: 'intervals', label: 'stretches and fingers' }, walked: { type: 'row', label: 'steps to each stretch' } },
      *steps({ stretches }) {
        let left = 0, right = 0, count = 0
        const walked = []
        yield { at: 'begin', say: 'Both fingers lie on place 0, and nothing is counted yet.', vars: { left, right, steps: count }, strip: { ...bars(stretches), at: { left, right } }, walked: { cells: [] } }
        for (const [first, last] of stretches) {
          const i = walked.length, l = Math.abs(first - left), r = Math.abs(last - right), way = (a, b) => (a === b ? 'stays' : `steps to ${Math.abs(a - b) > 7 ? `${a + Math.sign(b - a)}, and on and on to ${b}` : range(1, Math.abs(a - b) + 1).map((k) => a + k * Math.sign(b - a)).join(', ')}`)
          walked.push(l + r)
          count += l + r
          yield { at: ['next', ...(l ? ['left'] : []), ...(r ? ['right'] : [])], say: `Stretch ${i}: the left finger ${way(left, first)}, the right one ${way(right, last)}. ${l + r ? `That is ${steps(l + r)} more.` : 'Nothing to count.'}`, vars: { left: first, right: last, steps: count }, strip: { ...bars(stretches), tone: { now: [i], gone: range(0, i) }, at: { left: first, right: last } }, walked: { cells: [...walked], tone: { now: [i] } } }
          left = first; right = last
        }
        yield { at: 'end', say: `The last stretch is shown after ${steps(count)}.`, vars: { steps: count }, strip: { ...bars(stretches), at: { left, right } }, walked: { cells: [...walked], tone: { good: range(0, walked.length) } } }
        return count
      },
      code: {
        python: `
def finger_steps(stretches):
    left = right = steps = 0                          #@ begin
    for first, last in stretches:                     #@ next
        while left != first:
            left += 1 if left < first else -1         #@ left
            steps += 1                                #@ left
        while right != last:
            right += 1 if right < last else -1        #@ right
            steps += 1                                #@ right
    return steps                                      #@ end
`,
        js: `
function fingerSteps(stretches) {
  let left = 0, right = 0, steps = 0;                 //@ begin
  for (const [first, last] of stretches) {            //@ next
    while (left !== first) {
      left += left < first ? 1 : -1;                  //@ left
      steps++;                                        //@ left
    }
    while (right !== last) {
      right += right < last ? 1 : -1;                 //@ right
      steps++;                                        //@ right
    }
  }
  return steps;                                       //@ end
}
`,
        java: `
class Solution {
  static long fingerSteps(int[][] stretches) {
    int left = 0, right = 0;                          //@ begin
    long steps = 0;                                   //@ begin
    for (int[] stretch : stretches) {                 //@ next
      int first = stretch[0], last = stretch[1];      //@ next
      while (left != first) {
        left += left < first ? 1 : -1;                //@ left
        steps++;                                      //@ left
      }
      while (right != last) {
        right += right < last ? 1 : -1;               //@ right
        steps++;                                      //@ right
      }
    }
    return steps;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long fingerSteps(const vector<vector<int>>& stretches) {
  int left = 0, right = 0;                            //@ begin
  long long steps = 0;                                //@ begin
  for (const auto& stretch : stretches) {             //@ next
    int first = stretch[0], last = stretch[1];        //@ next
    while (left != first) {
      left += left < first ? 1 : -1;                  //@ left
      steps++;                                        //@ left
    }
    while (right != last) {
      right += right < last ? 1 : -1;                 //@ right
      steps++;                                        //@ right
    }
  }
  return steps;                                       //@ end
}
`,
      },
    },
    {
      id: 'add-two-distances',
      name: 'Add two distances for each stretch',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two subtractions and two sums for each of the n stretches, however far apart they lie. For 200,000 stretches that is under a million small steps.',
      idea: [
        'A finger that goes from place 9 to place 4 passes five places, and the same from 4 to 9. So its way is the difference of the two places without the sign.',
        'Remember where both fingers lie. For each stretch add the two distances and then put the fingers on their new places. They begin at 0 and 0.',
      ],
      right: 'A finger never needs a detour, so from one place to another it takes exactly as many steps as the places lie apart. Each way begins where the last one ended, and these ways together are all that is walked.',
      use: 'To judge an order before you use it. Methods that answer questions about ranges by moving two ends do as much work as this number says.',
      views: { strip: { type: 'intervals', label: 'stretches and fingers' }, distances: { type: 'grid', look: 'table', label: 'distance to each stretch' } },
      *steps({ stretches }) {
        let left = 0, right = 0, count = 0
        const rows = [stretches.map(() => null), stretches.map(() => null)]
        const draw = (tone) => ({ rows: rows.map((row) => [...row]), top: range(0, stretches.length), left: ['left', 'right'], tone })
        yield { at: 'begin', say: 'Both fingers begin on place 0. One distance is needed for each finger and stretch.', vars: { left, right, steps: count }, strip: { ...bars(stretches), at: { left, right } }, distances: draw({}) }
        for (let i = 0; i < stretches.length; i++) {
          const [first, last] = stretches[i]
          rows[0][i] = Math.abs(first - left)
          rows[1][i] = Math.abs(last - right)
          count += rows[0][i] + rows[1][i]
          yield { at: ['next', 'add', 'move'], say: `From ${left} to ${first} the distance is ${rows[0][i]}, from ${right} to ${last} it is ${rows[1][i]}. The sum grows to ${count}.`, vars: { left: first, right: last, steps: count }, strip: { ...bars(stretches), tone: { now: [i], gone: range(0, i) }, at: { left: first, right: last } }, distances: draw({ now: [[0, i], [1, i]] }) }
          left = first; right = last
        }
        yield { at: 'end', say: `All distances together make ${count}.`, vars: { steps: count }, strip: { ...bars(stretches), at: { left, right } }, distances: draw({ good: stretches.flatMap((_, i) => [[0, i], [1, i]]) }) }
        return count
      },
      code: {
        python: `
def finger_steps(stretches):
    left = right = steps = 0                          #@ begin
    for first, last in stretches:                     #@ next
        steps += abs(first - left) + abs(last - right)  #@ add
        left, right = first, last                     #@ move
    return steps                                      #@ end
`,
        js: `
function fingerSteps(stretches) {
  let left = 0, right = 0, steps = 0;                 //@ begin
  for (const [first, last] of stretches) {            //@ next
    steps += Math.abs(first - left) + Math.abs(last - right);  //@ add
    left = first;                                     //@ move
    right = last;                                     //@ move
  }
  return steps;                                       //@ end
}
`,
        java: `
class Solution {
  static long fingerSteps(int[][] stretches) {
    int left = 0, right = 0;                          //@ begin
    long steps = 0;                                   //@ begin
    for (int[] stretch : stretches) {                 //@ next
      int first = stretch[0], last = stretch[1];      //@ next
      steps += Math.abs(first - left);                //@ add
      steps += Math.abs(last - right);                //@ add
      left = first;                                   //@ move
      right = last;                                   //@ move
    }
    return steps;                                     //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long fingerSteps(const vector<vector<int>>& stretches) {
  int left = 0, right = 0;                            //@ begin
  long long steps = 0;                                //@ begin
  for (const auto& stretch : stretches) {             //@ next
    int first = stretch[0], last = stretch[1];        //@ next
    steps += abs(first - left);                       //@ add
    steps += abs(last - right);                       //@ add
    left = first;                                     //@ move
    right = last;                                     //@ move
  }
  return steps;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the sign of the difference',
      js: `
function fingerSteps(stretches) {
  let left = 0, right = 0, steps = 0;
  for (const [first, last] of stretches) {
    steps += first - left + last - right;
    left = first;
    right = last;
  }
  return steps;
}
`,
    },
    {
      name: 'Begins at the first stretch',
      js: `
function fingerSteps(stretches) {
  let [left, right] = stretches[0], steps = 0;
  for (const [first, last] of stretches) {
    steps += Math.abs(first - left) + Math.abs(last - right);
    left = first;
    right = last;
  }
  return steps;
}
`,
    },
    {
      name: 'Adds the lengths of the stretches',
      js: `
function fingerSteps(stretches) {
  return stretches.reduce((steps, [first, last]) => steps + last - first, 0);
}
`,
    },
    {
      name: 'Follows only the left finger',
      js: `
function fingerSteps(stretches) {
  let left = 0, steps = 0;
  for (const [first] of stretches) {
    steps += Math.abs(first - left);
    left = first;
  }
  return steps;
}
`,
    },
    {
      name: 'Takes the longer one of the two ways',
      js: `
function fingerSteps(stretches) {
  let left = 0, right = 0, steps = 0;
  for (const [first, last] of stretches) {
    steps += Math.max(Math.abs(first - left), Math.abs(last - right));
    left = first;
    right = last;
  }
  return steps;
}
`,
    },
    {
      name: 'Goes back to the start each time',
      js: `
function fingerSteps(stretches) {
  return stretches.reduce((steps, [first, last]) => steps + first + last, 0);
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function fingerSteps(stretches) {
  let left = 0, right = 0, steps = 0;
  for (const [first, last] of stretches) {
    steps = (steps + Math.abs(first - left) + Math.abs(last - right)) | 0;
    left = first;
    right = last;
  }
  return steps;
}
`,
    },
  ],
  mistakes: [
    { title: 'A way back that is negative', text: 'From place 7 to place 2 the difference is −5, but the finger walks 5 steps. Without `abs` all ways back are taken off the sum again, and only the last stretch decides the answer.', wrong: 'Keeps the sign of the difference', shows: { stretches: [[2, 7], [1, 2]] } },
    { title: 'The first way is free', text: 'The fingers lie on place 0 before anything is shown. Who sets them on the first stretch right away misses the way there.', wrong: 'Begins at the first stretch', shows: { stretches: [[2, 3]] } },
    { title: 'How long instead of how far', text: 'The length of a stretch says nothing about the way to it. A long one right beside the last one is cheap, and a single place at the other end is dear.', wrong: 'Adds the lengths of the stretches', shows: { stretches: [[4, 4]] } },
    { title: 'Forgetting to put the fingers down', text: 'After adding, left and right have to take their new places. Otherwise every way is measured from place 0.', wrong: 'Goes back to the start each time', shows: { stretches: [[1, 2], [1, 3]] } },
  ],
  questions: [
    { q: 'What is this number good for?', a: 'Some questions about ranges have no formula, for example how many different values stand in a range. Then one keeps a count for the range between two fingers and mends it with every step. So the steps are the work, and this number tells it beforehand.' },
    { q: 'How do I find an order that needs few steps?', a: 'Cut the strip into blocks of about √n places and sort the stretches by the block of their first place, and inside a block by their last place. The left finger then moves about one block at a time, and the right one sweeps across once for each block.' },
    { q: 'Is there a best order?', a: 'There is one, but finding it is the travelling salesman problem with distances along streets: each stretch is a point with two coordinates. Nobody knows a quick way that always finds it. Sorting by blocks is not the best order, but good enough to be safe.' },
  ],
  related: ['largest-distance-walking-along-streets', 'different-values-in-a-range', 'most-frequent-value-in-a-range', 'sums-of-blocks-of-equal-size'],
}
