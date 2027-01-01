const walk = (gains) => gains.reduce((list, g) => [...list, list.at(-1) + g], [0])
const path = (heights, last = heights.length - 1) => ({ points: heights.map((h, i) => [i, h]), lines: heights.slice(1).map((_, i) => (i < last ? [i, i + 1] : [i, i + 1, 'gone'])) })

export default {
  rank: 1001,
  title: 'Highest point of a hike',
  also: ['highest altitude', 'largest prefix sum', 'maximum running total'],
  level: 'easy',
  parts: { arrays: 'first-steps' },
  tags: ['prefix sums'],
  topics: ['arrays'],
  about: 'A hiker only noted how far each part of the way went up or down. Find how high the walk got.',

  task: [
    'A walk begins at height 0. The list `gains` says for each part of it, in order, by how many metres it went up, or down when the number is negative.',
    'Return the greatest height of the whole walk. The start counts too: when every part leads down, the answer is 0.',
  ],
  call: {
    name: 'highestPoint',
    takes: { gains: { type: 'int[]', label: 'Up or down in each part', min: -10000, max: 10000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { gains: [3, -1, 4, -7, 2, 3] }, out: 6, why: 'The heights are 0, 3, 2, 6, −1, 1 and 4. The third part ends at 6, and nothing later gets there again.' },
    { in: { gains: [-2, -3, 4] }, out: 0, why: 'The heights are 0, −2, −5 and −1. The walk never climbs back to where it began, so the start is the highest point.' },
    { in: { gains: [2, 2, 1] }, out: 5, why: 'It only goes up, so the last point is the highest: 2 + 2 + 1.' },
  ],
  limits: [
    { is: '1 to 200,000 parts', so: 'Adding up from the start for every point would take about 20 billion additions.' },
    { is: 'Each part between -10,000 and 10,000 metres', so: 'No height goes beyond 2 billion, which still fits into 32 bits.' },
  ],
  hints: [
    'The numbers in the list are not heights. Work out the heights of sample 1 on paper first, with the start.',
    'You know the height before a part and what the part adds. What do you have to add up again for the next point?',
    'Keep the height you are at and the greatest one so far. Which value does the greatest one have before the first step?',
  ],
  asks: {
    views: { gains: { type: 'row', label: 'gains' }, walk: { type: 'plane', label: 'the walk: point, height' } },
    *steps({ gains }) {
      const heights = walk(gains), draw = (say, tone = {}, cells = {}) => ({ say, gains: { cells: gains, tone: cells }, walk: { ...path(heights), tone } })
      yield draw('Six parts of a walk. It begins at height 0, on the left.', { now: [0] })
      yield draw('The first part goes up by 3, so the next point lies at 3.', { now: [1] }, { now: [0] })
      yield draw('The second one goes down by 1. From 3 that leads to 2.', { now: [2] }, { now: [1] })
      yield draw('4 is the largest number in the list, but it is not a height. It only says how far this part climbs.', { now: [3] }, { bad: [2] })
      yield draw('The highest point lies at 6, so the answer is 6.', { good: [3] })
    },
  },
  hidden: [
    { name: 'One part up', in: { gains: [7] }, breaks: 'Code that only looks at the height before each part and never at the last one.', catches: ['Looks before each part and never at the end'] },
    { name: 'One part down', in: { gains: [-4] }, breaks: 'Code that begins with the height after the first part. The start at 0 is a point of the walk as well.', catches: ['Forgets that the start counts'] },
    { name: 'Down all the way', in: { gains: [-3, -1, -6, -2] }, breaks: 'The same mistake on a longer walk: every height after the start is below 0.', catches: ['Forgets that the start counts'] },
    { name: 'The last step decides', in: { gains: [5, -2, 1, 3] }, breaks: 'Stopping one part too early. The highest point is the very last one.', catches: ['Looks before each part and never at the end'] },
    { name: 'The top is long over', in: { gains: [6, 3, -8, 2, 1] }, breaks: 'Returning the height at the end of the walk instead of the greatest one on the way.', catches: ['Returns the height at the end'] },
    { name: 'Many small steps beat a large one', in: { gains: [-9, 8, 1, 1, 1, 1] }, breaks: 'Returning the largest single part. The climb of 8 begins far below the start.', catches: ['Returns the largest part'] },
    { name: 'A dip below the start', in: { gains: [2, -6, 5, -4, 6] }, breaks: 'Setting the height back to 0 whenever it falls below the start, as for the best stretch of a list.', catches: ['Begins again at 0 after a dip'] },
    { name: 'Largest size, up all the way', size: 200000, make: (r, n) => ({ gains: Array(n).fill(10000) }), want: ({ gains }) => gains.length * 10000, breaks: 'Adding up from the start for every point: 20 billion additions are far too many.', catches: ['from-the-start'] },
    { name: 'Largest size, down all the way', size: 200000, make: (r, n) => ({ gains: Array(n).fill(-10000) }), want: () => 0, breaks: 'A start value such as the smallest number of a language, when the 0 at the start is forgotten.', catches: ['Forgets that the start counts', 'from-the-start'] },
    { name: 'Largest size, up and down', size: 200000, make: 'random', breaks: 'Every mistake that only shows on a long walk, and adding up from the start again and again.', catches: ['Begins again at 0 after a dip', 'from-the-start'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ gains: r.ints(n, n > 8 ? -10000 : -6, n > 8 ? 10000 : 6) }),
  worst: (n) => ({ gains: Array.from({ length: n }, (_, i) => (i % 2 ? -3 : 5)) }),

  approaches: [
    {
      id: 'from-the-start',
      name: 'Add up from the start for every point',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The point after part i needs i additions. Over all points these are n · (n + 1) / 2, about 20 billion for the longest walk.',
      idea: [
        'The height of a point is the sum of all parts before it. So go through the points one after the other, and for each of them add up the parts from the first one on.',
        'Keep the greatest sum. Begin with 0, because the start of the walk is a point as well.',
      ],
      right: 'Every point of the walk is the start or the end of a part. The start has height 0, and the end of part i has the sum of the parts 0 to i. The loop works out exactly these heights and keeps the greatest, so none is missed and none is made up.',
      use: 'To check a faster solution, or for walks of a few thousand parts.',
      views: { gains: { type: 'row', label: 'gains' }, walk: { type: 'plane', label: 'the walk: point, height' } },
      *steps({ gains }) {
        const heights = walk(gains)
        let best = 0
        yield { at: 'begin', say: 'The walk begins at height 0, so that is the greatest height so far.', vars: { best }, gains: { cells: gains }, walk: { ...path(heights, 0), tone: { now: [0] } } }
        for (let last = 0; last < gains.length; last++) {
          const height = heights[last + 1], more = height > best, sum = gains.slice(0, last + 1).map((g, i) => (i ? (g < 0 ? `− ${-g}` : `+ ${g}`) : `${g}`.replace('-', '−'))).join(' ')
          if (more) best = height
          yield {
            at: ['add', ...(more ? ['best'] : [])],
            say: `Point ${last + 1}: ${last ? `add up again from the first part, ${sum} = ${`${height}`.replace('-', '−')}` : `the first part alone leads to ${`${height}`.replace('-', '−')}`}. ${more ? 'That is higher than all before.' : `The greatest stays ${best}.`}`,
            vars: { best, last, height }, gains: { cells: gains, span: { added: [0, last] }, tone: { now: [last], pair: Array.from({ length: last }, (_, i) => i) } }, walk: { ...path(heights, last + 1), tone: more ? { good: [last + 1] } : { now: [last + 1] } },
          }
        }
        yield { at: 'end', say: `All points are worked out. The greatest height is ${best}.`, vars: { best }, gains: { cells: gains }, walk: { ...path(heights), tone: { good: heights.flatMap((h, i) => (h === best ? [i] : [])) } } }
        return best
      },
      code: {
        python: `
def highest_point(gains):
    best = 0                               #@ begin
    for last in range(len(gains)):
        height = 0                         #@ add
        for i in range(last + 1):          #@ add
            height += gains[i]             #@ add
        if height > best:
            best = height                  #@ best
    return best                            #@ end
`,
        js: `
function highestPoint(gains) {
  let best = 0;                                         //@ begin
  for (let last = 0; last < gains.length; last++) {
    let height = 0;                                     //@ add
    for (let i = 0; i <= last; i++) height += gains[i]; //@ add
    if (height > best) best = height;                   //@ best
  }
  return best;                                          //@ end
}
`,
        java: `
class Solution {
  static int highestPoint(int[] gains) {
    int best = 0;                                          //@ begin
    for (int last = 0; last < gains.length; last++) {
      int height = 0;                                      //@ add
      for (int i = 0; i <= last; i++) height += gains[i];  //@ add
      if (height > best) best = height;                    //@ best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int highestPoint(const vector<int>& gains) {
  int best = 0;                                          //@ begin
  for (int last = 0; last < (int)gains.size(); last++) {
    int height = 0;                                      //@ add
    for (int i = 0; i <= last; i++) height += gains[i];  //@ add
    if (height > best) best = height;                    //@ best
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'carry',
      name: 'Carry the height along',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one comparison for each part, and two numbers to remember, however long the walk is.',
      idea: [
        'Two neighbouring points share all parts but one. Who knows the height before a part only has to add this one part.',
        'So walk along with the hiker: one number says how high you are, a second one what the greatest height was. After each part compare the two.',
      ],
      right: 'Before the first part the height is 0, which is true. If it is true before a part, it is true after it, because the part adds exactly its own number. So the height is right at every point, each point is compared once, and the greatest one stays.',
      use: 'Always. The same running total answers many questions about the beginning of a list.',
      views: { gains: { type: 'row', label: 'gains' }, walk: { type: 'plane', label: 'the walk: point, height' } },
      *steps({ gains }) {
        const heights = walk(gains)
        let height = 0, best = 0
        yield { at: 'begin', say: 'Before the first part you stand at 0, and 0 is also the greatest height so far.', vars: { height, best }, gains: { cells: gains }, walk: { ...path(heights, 0), tone: { now: [0] } } }
        for (let i = 0; i < gains.length; i++) {
          const from = height, more = from + gains[i] > best
          height += gains[i]
          if (more) best = height
          const text = (x) => `${x}`.replace('-', '−')
          yield {
            at: ['step', ...(more ? ['best'] : [])],
            say: `From ${text(from)} it goes ${gains[i] < 0 ? `down by ${-gains[i]}` : `up by ${gains[i]}`}, to ${text(height)}. ${more ? 'No point was higher, so note it.' : `${best} stays the greatest.`}`,
            vars: { height, best }, gains: { cells: gains, at: { i }, tone: { now: [i], gone: Array.from({ length: i }, (_, k) => k) } }, walk: { ...path(heights, i + 1), tone: more ? { good: [i + 1] } : { now: [i + 1] } },
          }
        }
        yield { at: 'end', say: `The walk is over. Its highest point lay at ${best}.`, vars: { height, best }, gains: { cells: gains }, walk: { ...path(heights), tone: { good: heights.flatMap((h, i) => (h === best ? [i] : [])) } } }
        return best
      },
      code: {
        python: `
def highest_point(gains):
    height = best = 0          #@ begin
    for gain in gains:
        height += gain         #@ step
        if height > best:      #@ step
            best = height      #@ best
    return best                #@ end
`,
        js: `
function highestPoint(gains) {
  let height = 0, best = 0;            //@ begin
  for (const gain of gains) {
    height += gain;                    //@ step
    if (height > best) best = height;  //@ step best
  }
  return best;                         //@ end
}
`,
        java: `
class Solution {
  static int highestPoint(int[] gains) {
    int height = 0, best = 0;            //@ begin
    for (int gain : gains) {
      height += gain;                    //@ step
      if (height > best) best = height;  //@ step best
    }
    return best;                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int highestPoint(const vector<int>& gains) {
  int height = 0, best = 0;            //@ begin
  for (int gain : gains) {
    height += gain;                    //@ step
    if (height > best) best = height;  //@ step best
  }
  return best;                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Returns the largest part',
      js: `
function highestPoint(gains) {
  return Math.max(0, gains.reduce((a, b) => Math.max(a, b), 0));
}
`,
    },
    {
      name: 'Forgets that the start counts',
      js: `
function highestPoint(gains) {
  let height = gains[0], best = gains[0];
  for (let i = 1; i < gains.length; i++) {
    height += gains[i];
    best = Math.max(best, height);
  }
  return best;
}
`,
    },
    {
      name: 'Returns the height at the end',
      js: `
function highestPoint(gains) {
  let height = 0;
  for (const gain of gains) height += gain;
  return Math.max(0, height);
}
`,
    },
    {
      name: 'Looks before each part and never at the end',
      js: `
function highestPoint(gains) {
  let height = 0, best = 0;
  for (const gain of gains) {
    best = Math.max(best, height);
    height += gain;
  }
  return best;
}
`,
    },
    {
      name: 'Begins again at 0 after a dip',
      js: `
function highestPoint(gains) {
  let height = 0, best = 0;
  for (const gain of gains) {
    height = Math.max(0, height + gain);
    best = Math.max(best, height);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the numbers for heights', text: 'The list says how much each part changes the height. The largest number in it is the steepest climb, not the highest point. Only the running total is a height.', wrong: 'Returns the largest part', shows: { gains: [2, 2, 1] } },
    { title: 'Leaving out the start', text: 'The hiker stands at 0 before the first part. When the walk only leads down, this is the highest point, and a best value that begins with the first part comes out below it.', wrong: 'Forgets that the start counts', shows: { gains: [-4] } },
    { title: 'Going back to 0 after a dip', text: 'For the best stretch inside a list a total below 0 is thrown away. Here it is the true height of the hiker, and every later point builds on it.', wrong: 'Begins again at 0 after a dip', shows: { gains: [-2, -3, 4] } },
  ],
  questions: [
    { q: 'What is a prefix sum?', a: 'The sum of a list from its first number up to some place. The heights of this walk are the prefix sums of the parts, with the 0 of the empty beginning in front.' },
    { q: 'How do I also find where the highest point is?', a: 'Note the number of the part together with the new greatest height. With a strict comparison you keep the first of several equally high points, with “greater or equal” the last one.' },
    { q: 'Why is this easier than the largest sum of a stretch?', a: 'Here every sum begins at the same place, the start of the walk. For the best stretch the beginning is free as well, so the smallest total so far has to be remembered too.' },
  ],
  related: ['largest-sum-of-a-stretch', 'sum-of-a-range-many-questions', 'place-where-both-sides-are-equal'],
}
