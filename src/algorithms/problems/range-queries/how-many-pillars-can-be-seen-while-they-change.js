const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pillarsIn = (a, b) => (a === b ? `pillar ${a}` : `pillars ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const most = (n) => Math.max(1, Math.floor(n * 0.4))
const BARS = { type: 'row', bars: true, label: 'height of each pillar' }
// The pillars of a stretch that are seen from its own left end
const seenIn = (heights, a, b) => { let top = 0; return range(a, b + 1).filter((i) => heights[i] > top && (top = heights[i])) }

export default {
  rank: 28024,
  title: 'How many pillars can be seen while they change',
  known: ['segment tree with a walk in each join'],
  also: ['count prefix maxima with point updates', 'number of visible buildings dynamic', 'skyline records with updates', 'log squared segment tree'],
  level: 'very hard',
  sections: ['offline-methods', 'arrays'],
  parts: { 'range-queries': 'several-facts' },
  tags: ['segment tree', 'divide and conquer', 'counting'],
  topics: ['segment-trees'],
  about: 'You look along a row of pillars and see only those that rise above all before them. Count them again after every repair.',

  task: [
    'In an old temple garden a row of pillars stands along a straight path. `heights[i]` is the height of pillar `i`, counted from 0. You stand at the left end, close to the ground, and look along the row. You see a pillar if it is higher than every pillar before it. Pillar 0 is always seen, and a pillar that is only as high as an earlier one is hidden.',
    'The garden is being repaired. Each entry `[i, height]` of `changes` gives pillar `i` a new height, which can be higher or lower than the old one. The changes come one after the other and stay.',
    'Return for each change how many pillars you see right after it.',
  ],
  call: {
    name: 'visiblePillars',
    takes: {
      heights: { type: 'int[]', label: 'Height of each pillar', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 },
      changes: { type: 'int[][]', label: 'Changes (pillar, new height)', min: 0, max: 1000000000, least: 1, upTo: 80000, most: 5 },
    },
    gives: 'int[]',
    valid({ heights, changes }) {
      for (const change of changes) {
        if (change.length !== 2) return 'A change has two numbers, the pillar and its new height.'
        if (change[0] >= heights.length) return `The pillars go from 0 to ${heights.length - 1}.`
        if (change[1] < 1) return 'A pillar is at least 1 high.'
      }
      return undefined
    },
  },
  time: 2000,
  examples: [
    { in: { heights: [3, 5, 4, 5, 2, 6, 6, 9], changes: [[1, 2], [4, 7], [0, 6]] }, out: [5, 5, 3], why: 'After the first change the row is 3 2 4 5 2 6 6 9, and 3, 4, 5, 6 and 9 are seen. The second 6 is hidden by the first. Then 3, 4, 5, 7 and 9 are seen, and at last only 6, 7 and 9.' },
    { in: { heights: [2, 2, 2], changes: [[2, 3], [0, 4], [0, 1]] }, out: [2, 1, 3], why: 'A high first pillar hides all others. When it becomes 1, the row is 1 2 3 and everything is seen again.' },
    { in: { heights: [8], changes: [[0, 1]] }, out: [1], why: 'Nothing stands before the only pillar.' },
  ],
  limits: [
    { is: '1 to 200,000 pillars and 1 to 80,000 changes', so: 'Walking along the whole row after each change takes 16 billion steps.' },
    { is: 'Heights from 1 to 1,000,000,000', so: 'They are only compared with each other, so 32 bits are enough.' },
  ],
  hints: [
    'Cut the row in two halves, and say for each half how many of its pillars are seen from its own left end. Which of the two numbers is still right for the whole row, and which is not?',
    'Of the right half only the pillars count that rise above the highest one on the left. Call that height the line. How do you find the first pillar above the line without looking at all of them?',
    'The right half has two halves itself. If its left one stays below the line, forget it. If not, the first pillar above the line is in there. What do you know then about everything behind that left half, whatever the line is?',
  ],
  asks: {
    views: { bars: BARS },
    *steps({ heights, changes }) {
      const now = [...heights], draw = (say, tone = {}, vars = {}) => ({ say, vars, bars: { cells: [...now], tone } })
      yield draw('Eight pillars. You stand on the left and look along the row.')
      yield draw('You see 3, 5, 6 and 9. The 4 and the 2 are hidden, and so are the second 5 and the second 6: equal is not higher.', { good: [0, 1, 5, 7], bad: [2, 3, 4, 6] })
      now[1] = changes[0][1]
      yield draw('Pillar 1 is cut down to 2. Now pillars 2 and 3 appear behind it, and 5 are seen.', { now: [1], good: [0, 2, 3, 5, 7] }, { answer: 5 })
      now[4] = changes[1][1]
      yield draw('Pillar 4 grows to 7 and hides the 6 behind it. One comes, one goes: 5 again.', { now: [4], good: [0, 2, 3, 7], bad: [5, 6] }, { answer: 5 })
      now[0] = changes[2][1]
      yield draw('Pillar 0 grows to 6. One change, and pillars 2 and 3 are gone. 3 are seen.', { now: [0], good: [4, 7], bad: [1, 2, 3, 5, 6] }, { answer: 3 })
    },
  },
  hidden: [
    { name: 'One pillar', in: { heights: [1000000000], changes: [[0, 1], [0, 1000000000]] }, breaks: 'A tree that needs two halves. Here the root is the only pillar, and it is always seen.' },
    { name: 'All of one height', in: { heights: [5, 5, 5, 5, 5], changes: [[3, 5], [4, 6], [4, 5]] }, breaks: 'Counting a pillar that is only as high as an earlier one. Only the first 5 is seen here, and once the 6.', catches: ['Counts equal heights as seen'] },
    { name: 'Small steps behind a high one', in: { heights: [9, 1, 2, 3, 4], changes: [[1, 2], [0, 3]] }, breaks: 'Comparing a pillar only with the one before it. All these small steps are hidden by the 9.', catches: ['Compares only with the pillar before'] },
    { name: 'The first one hides all, then none', in: { heights: [1, 2, 3, 4, 5, 6], changes: [[0, 7], [0, 1]] }, breaks: 'Code that only mends the count around the changed pillar. This change touches one pillar and hides five.' },
    { name: 'Low ones in a half that is higher', in: { heights: [5, 1, 2, 8], changes: [[1, 3]] }, breaks: 'Taking the count of the right half as it is because its highest pillar is seen. The 2 stays hidden behind the 5.', catches: ['Takes the whole right half if it is higher'] },
    { name: 'A part that looks different alone', in: { heights: [1, 2, 1, 1, 3, 9, 4, 5], changes: [[2, 2]] }, breaks: 'Adding what the last two pillars show when seen alone. Behind the 9 none of them is seen.', catches: ['Adds the right child as it stands alone'] },
    { name: 'Going left and forgetting the right', in: { heights: [2, 1, 1, 1, 3, 4, 8, 9], changes: [[1, 2]] }, breaks: 'Going down to the first pillar above the line and losing what stands behind: 4, 8 and 9 are seen as well.', catches: ['Forgets what stands behind'] },
    { name: 'Two changes that build on each other', in: { heights: [1, 2, 3], changes: [[0, 5], [2, 4]] }, breaks: 'Starting from the first heights for each change. Pillar 0 is still 5 high when pillar 2 becomes 4.', catches: ['Forgets the earlier changes'] },
    { name: 'Three thousand pillars, by chance', size: 3000, make: (r, n) => ({ heights: range(0, n).map((i) => i + r.int(1, 60)), changes: r.list(n >> 1, () => { const i = r.int(0, n - 1); return [i, i + r.int(1, 90)] }) }), breaks: 'Any slip in the walk. The row rises slowly with many small dips, so hundreds of pillars are seen.', catches: ['Adds the right child as it stands alone', 'Counts equal heights as seen', 'Forgets what stands behind'] },
    { name: 'Largest size, all seen all the time', size: 200000, make: (r, n) => ({ heights: range(0, n).map((i) => 5000 * i + 1), changes: r.list(most(n), () => { const i = r.int(0, n - 1); return [i, 5000 * i + r.int(1, 5000)] }) }), want: ({ heights, changes }) => changes.map(() => heights.length), breaks: 'Walking along the row after each change. And a tree that visits all pillars that are seen: here it is always all 200,000.', catches: ['walk-each-time'] },
    { name: 'Largest size, only pillar 0 changes', size: 200000, make: (r, n) => ({ heights: range(1, n + 1), changes: r.list(most(n), (i) => [0, i % 2 ? 1 : r.int(1, n)]) }), want: ({ heights, changes }) => changes.map(([, h]) => 1 + heights.length - Math.max(h, 1)), breaks: 'Touching each pillar that appears or disappears. One change can concern nearly all of them.', catches: ['walk-each-time'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Walking along all 200,000 pillars for each of the 80,000 changes.', catches: ['walk-each-time'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), top = n ? 1000000000 : r.pick([5, 9])
    return { heights: r.ints(size, 1, top), changes: r.list(n ? most(n) : r.int(1, 5), () => [r.int(0, size - 1), r.int(1, top)]) }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => 10 * i + 1), changes: range(0, n).map((i) => [(i * 7) % n, 10 * ((i * 7) % n) + 5]) }),

  approaches: [
    {
      id: 'walk-each-time',
      name: 'Walk along the row after each change',
      time: 'O(n · q)', space: 'O(1)',
      growth: false,
      cost: 'For q changes. Each walk passes all n pillars, also when nothing has changed in front of them.',
      idea: 'Write the new height into the list. Then walk from left to right and remember the highest pillar so far. Each one that is higher is seen and becomes the new highest.',
      right: 'A pillar is seen exactly if it is higher than the highest before it, for then it is higher than all of them. The walk knows this highest one at every moment.',
      use: 'For a few changes, or a few thousand pillars.',
      views: { bars: BARS },
      *steps({ heights: start, changes }) {
        const heights = [...start], out = []
        for (const [i, height] of changes) {
          const old = heights[i]
          heights[i] = height
          yield { at: 'set', say: `Pillar ${i} was ${old} high and is ${height} high now.`, vars: {}, bars: { cells: [...heights], tone: { now: [i] } } }
          const seen = seenIn(heights, 0, heights.length - 1)
          out.push(seen.length)
          yield { at: ['walk', 'higher', 'note'], say: `Walk along the row. The highest so far becomes ${seen.map((k) => heights[k]).join(', ')}. That is ${seen.length === 1 ? '1 pillar' : `${seen.length} pillars`}.`, vars: { count: seen.length }, bars: { cells: [...heights], tone: { good: seen, gone: range(0, heights.length).filter((k) => !seen.includes(k)) } } }
        }
        return out
      },
      code: {
        python: `
def visible_pillars(heights, changes):
    heights, answer = list(heights), []
    for i, height in changes:
        heights[i] = height            #@ set
        highest = count = 0            #@ walk
        for h in heights:              #@ walk
            if h > highest:            #@ walk
                highest = h            #@ higher
                count += 1             #@ higher
        answer.append(count)           #@ note
    return answer
`,
        js: `
function visiblePillars(heights, changes) {
  const row = [...heights];
  return changes.map(([i, height]) => {
    row[i] = height;                   //@ set
    let highest = 0, count = 0;        //@ walk
    for (const h of row) {             //@ walk
      if (h > highest) {               //@ walk
        highest = h;                   //@ higher
        count++;                       //@ higher
      }
    }
    return count;                      //@ note
  });
}
`,
        java: `
class Solution {
  static int[] visiblePillars(int[] heights, int[][] changes) {
    int[] row = heights.clone(), answer = new int[changes.length];
    for (int k = 0; k < changes.length; k++) {
      row[changes[k][0]] = changes[k][1];  //@ set
      int highest = 0, count = 0;      //@ walk
      for (int h : row) {              //@ walk
        if (h > highest) {             //@ walk
          highest = h;                 //@ higher
          count++;                     //@ higher
        }
      }
      answer[k] = count;               //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> visiblePillars(vector<int> heights, const vector<vector<int>>& changes) {
  vector<int> answer;
  for (const vector<int>& change : changes) {
    heights[change[0]] = change[1];    //@ set
    int highest = 0, count = 0;        //@ walk
    for (int h : heights) {            //@ walk
      if (h > highest) {               //@ walk
        highest = h;                   //@ higher
        count++;                       //@ higher
      }
    }
    answer.push_back(count);           //@ note
  }
  return answer;
}
`,
      },
    },
    {
      id: 'walk-in-each-join',
      name: 'A tree that walks down when it joins',
      time: 'O(n + q log² n)', space: 'O(n)',
      growth: false,
      cost: 'For q changes. A change joins 18 parts again for 200,000 pillars, and each join walks down at most as many levels as lie below it. That is no more than 171 steps in all.',
      idea: [
        'Build a tree over the row. Each part knows its highest pillar and how many of its pillars are seen by somebody who stands at its own left end.',
        'Join two halves. All that is seen in the left half stays seen. On the right only pillars above the highest one of the left count. Call this height the line. The stored count of the right half is no use, it was made without a line.',
        'So walk down in the right half to the first pillar above the line. If the left piece of a part stays below the line, nothing in it counts: go right. If it rises above, the first one is in there: go left. Before that, add what is seen of the part behind this left piece. It is the count of the part minus the count of its left piece, both known from before.',
      ],
      right: 'Why is the count behind a left piece known, although it was made without the line? Whoever stands there has to rise above the highest pillar of the left piece, and that one is higher than the line. So the line makes no difference for them. And in front of the first pillar above the line nothing is seen. So each level of the walk leaves one side open and settles the other one for good.',
      use: 'When two halves cannot be joined from a few numbers, but one side of the right half is always settled: records, rising rows that are picked greedily, visible things.',
      views: { bars: BARS, parts: { type: 'tree', label: 'highest pillar and how many are seen' } },
      *steps({ heights: start, changes }) {
        const heights = [...start], n = heights.length, out = []
        let size = 1
        while (size < n) size *= 2
        const high = [...Array(size).fill(0), ...heights, ...Array(size - n).fill(0)], seen = Array(2 * size).fill(1)
        const wide = (i) => size >> (31 - Math.clz32(i)), first = (i) => i * wide(i) - size, last = (i) => Math.min(n, first(i) + wide(i)) - 1, name = (i) => pillarsIn(first(i), last(i)), there = (i) => first(i) < n
        const join = (i) => { seen[i] = seenIn(heights, first(i), last(i)).length; high[i] = Math.max(high[2 * i], high[2 * i + 1]) }
        for (let i = size - 1; i > 0; i--) if (there(i)) join(i)
        const draw = (at, say, vars = {}, cells = {}, tone = {}, span) => ({
          at, say, vars,
          bars: { cells: [...heights], tone: cells, span: span ? { part: [first(span), last(span)] } : {} },
          parts: { cells: range(1, 2 * size).map((i) => (there(i) ? high[i] : null)), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter(there).map((i) => i - 1)])), notes: Object.fromEntries(range(1, size).filter(there).map((i) => [i - 1, `${seen[i]} seen`])) },
        })
        yield draw('build', `Each part knows its highest pillar and how many are seen from its own left end. In the whole row ${seen[1] === 1 ? '1 is' : `${seen[1]} are`}.`)
        for (const [k, [place, height]] of changes.entries()) {
          const old = heights[place]
          heights[place] = height
          high[size + place] = height
          yield draw('set', `Pillar ${place} goes from ${old} to ${height}. ${size === 1 ? 'It is the only one.' : k ? 'The parts above it are due again, the lowest one first.' : 'Only the parts above it have to be joined again.'}`, {}, { now: [place] }, { now: [size + place], pair: range(1, size).filter((i) => place >= first(i) && place < first(i) + wide(i)) })
          for (let i = (size + place) >> 1; i > 0; i >>= 1) {
            const line = high[2 * i], left = seenIn(heights, first(2 * i), last(2 * i)), right = 2 * i + 1
            if (!(high[right] > line)) {
              join(i)
              yield draw(['line', 'join'], `${big(name(i))}: nothing on the right rises above the line, ${line}. ${left.length === 1 ? 'Only the 1' : `The ${left.length}`} of the left half ${left.length === 1 ? 'is' : 'are'} seen.`, { line, more: 0 }, { good: left, gone: range(first(right), last(right) + 1) }, { now: [i], gone: there(right) ? [right] : [] }, i)
              continue
            }
            let part = right, more = 0
            while (part < size) {
              const l = 2 * part, behind = seen[part] - seen[l]
              if (high[l] > line) {
                more += behind
                yield draw(['line', 'known'], `Line ${line} for ${name(part)}: the first one above it is in ${name(l)}. Behind them ${behind === 1 ? '1 is' : `${behind} are`} seen, whatever the line is: ${seen[part]} − ${seen[l]}.`, { line, more }, { good: seenIn(heights, first(part), last(part)).filter((k) => k > last(l)), pair: range(first(l), last(l) + 1) }, { now: [l], good: [l + 1], pair: [part] }, i)
                part = l
              } else {
                yield draw(['line', 'skip'], `Line ${line} for ${name(part)}: ${name(l)} ${l >= size ? 'is' : 'are'} ${high[l]} high${l >= size ? '' : ' at most'}, so nothing counts there. Go on behind.`, { line, more }, { gone: range(first(l), last(l) + 1), pair: range(first(l + 1), last(l + 1) + 1) }, { now: [l + 1], gone: [l], pair: [part] }, i)
                part = l + 1
              }
            }
            more++
            join(i)
            yield draw(part === right ? ['line', 'first', 'join'] : ['first', 'join'], `${big(name(i))}: pillar ${first(part)} with ${high[part]} is the first above the line ${line}. ${left.length} on the left and ${more} on the right make ${seen[i]}.`, { line, more }, { good: seenIn(heights, first(i), last(i)) }, { now: [i], good: [part] }, i)
          }
          out.push(seen[1])
          if (size === 1) yield draw('note', 'The root is this pillar, so the answer is 1.')
        }
        yield draw('note', `After each change the count of the root was the answer: ${out.join(', ')}.`, {}, { good: seenIn(heights, 0, n - 1) }, { good: [1] })
        return out
      },
      code: {
        python: `
def visible_pillars(heights, changes):
    size = 1
    while size < len(heights):
        size *= 2
    high = [0] * size + list(heights) + [0] * (size - len(heights))
    seen = [1] * (2 * size)

    def join(i):
        line, part, more = high[2 * i], 2 * i + 1, 0      #@ line
        if high[part] > line:                             #@ line
            while part < size:
                left = 2 * part
                if high[left] > line:
                    more += seen[part] - seen[left]       #@ known
                    part = left                           #@ known
                else:
                    part = left + 1                       #@ skip
            more += 1                                     #@ first
        seen[i] = seen[2 * i] + more                      #@ join
        high[i] = max(line, high[2 * i + 1])              #@ join

    for i in range(size - 1, 0, -1):                      #@ build
        join(i)                                           #@ build
    answer = []
    for place, height in changes:
        i = size + place                                  #@ set
        high[i] = height                                  #@ set
        while i > 1:
            i //= 2
            join(i)
        answer.append(seen[1])                            #@ note
    return answer
`,
        js: `
function visiblePillars(heights, changes) {
  let size = 1;
  while (size < heights.length) size *= 2;
  const high = new Array(2 * size).fill(0), seen = new Array(2 * size).fill(1);
  heights.forEach((h, i) => { high[size + i] = h; });

  const join = (i) => {
    const line = high[2 * i];                             //@ line
    let part = 2 * i + 1, more = 0;                       //@ line
    if (high[part] > line) {                              //@ line
      while (part < size) {
        const left = 2 * part;
        if (high[left] > line) {
          more += seen[part] - seen[left];                //@ known
          part = left;                                    //@ known
        } else {
          part = left + 1;                                //@ skip
        }
      }
      more++;                                             //@ first
    }
    seen[i] = seen[2 * i] + more;                         //@ join
    high[i] = Math.max(line, high[2 * i + 1]);            //@ join
  };

  for (let i = size - 1; i > 0; i--) join(i);             //@ build
  return changes.map(([place, height]) => {
    let i = size + place;                                 //@ set
    high[i] = height;                                     //@ set
    while (i > 1) {
      i >>= 1;
      join(i);
    }
    return seen[1];                                       //@ note
  });
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int size;
  static int[] high, seen;

  static void join(int i) {
    int line = high[2 * i], part = 2 * i + 1, more = 0;   //@ line
    if (high[part] > line) {                              //@ line
      while (part < size) {
        int left = 2 * part;
        if (high[left] > line) {
          more += seen[part] - seen[left];                //@ known
          part = left;                                    //@ known
        } else {
          part = left + 1;                                //@ skip
        }
      }
      more++;                                             //@ first
    }
    seen[i] = seen[2 * i] + more;                         //@ join
    high[i] = Math.max(line, high[2 * i + 1]);            //@ join
  }

  static int[] visiblePillars(int[] heights, int[][] changes) {
    size = 1;
    while (size < heights.length) size *= 2;
    high = new int[2 * size];
    seen = new int[2 * size];
    Arrays.fill(seen, 1);
    System.arraycopy(heights, 0, high, size, heights.length);
    for (int i = size - 1; i > 0; i--) join(i);           //@ build
    int[] answer = new int[changes.length];
    for (int k = 0; k < changes.length; k++) {
      int i = size + changes[k][0];                       //@ set
      high[i] = changes[k][1];                            //@ set
      while (i > 1) {
        i /= 2;
        join(i);
      }
      answer[k] = seen[1];                                //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> visiblePillars(const vector<int>& heights, const vector<vector<int>>& changes) {
  int size = 1;
  while (size < (int)heights.size()) size *= 2;
  vector<int> high(2 * size), seen(2 * size, 1);
  copy(heights.begin(), heights.end(), high.begin() + size);

  auto join = [&](int i) {
    int line = high[2 * i], part = 2 * i + 1, more = 0;   //@ line
    if (high[part] > line) {                              //@ line
      while (part < size) {
        int left = 2 * part;
        if (high[left] > line) {
          more += seen[part] - seen[left];                //@ known
          part = left;                                    //@ known
        } else {
          part = left + 1;                                //@ skip
        }
      }
      more++;                                             //@ first
    }
    seen[i] = seen[2 * i] + more;                         //@ join
    high[i] = max(line, high[2 * i + 1]);                 //@ join
  };

  for (int i = size - 1; i > 0; i--) join(i);             //@ build
  vector<int> answer;
  for (const vector<int>& change : changes) {
    int i = size + change[0];                             //@ set
    high[i] = change[1];                                  //@ set
    while (i > 1) {
      i /= 2;
      join(i);
    }
    answer.push_back(seen[1]);                            //@ note
  }
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts equal heights as seen',
      js: `
function visiblePillars(heights, changes) {
  const row = [...heights];
  return changes.map(([i, height]) => {
    row[i] = height;
    let highest = 0, count = 0;
    for (const h of row) if (h >= highest) { highest = h; count++; }
    return count;
  });
}
`,
    },
    {
      name: 'Compares only with the pillar before',
      js: `
function visiblePillars(heights, changes) {
  const row = [...heights];
  return changes.map(([i, height]) => {
    row[i] = height;
    return row.filter((h, k) => k === 0 || h > row[k - 1]).length;
  });
}
`,
    },
    {
      name: 'Takes the whole right half if it is higher',
      js: `
function visiblePillars(heights, changes) {
  const row = [...heights];
  const look = (a, b) => {
    if (a === b) return [row[a], 1];
    const middle = (a + b) >> 1, [high, seen] = look(a, middle), [other, more] = look(middle + 1, b);
    return other > high ? [other, seen + more] : [high, seen];
  };
  return changes.map(([i, height]) => {
    row[i] = height;
    return look(0, row.length - 1)[1];
  });
}
`,
    },
    {
      name: 'Adds the right child as it stands alone',
      js: `
function visiblePillars(heights, changes) {
  let size = 1;
  while (size < heights.length) size *= 2;
  const high = Array(2 * size).fill(0), seen = Array(2 * size).fill(1);
  heights.forEach((h, i) => { high[size + i] = h; });
  const look = (part, line) => {
    if (high[part] <= line) return 0;
    if (part >= size) return 1;
    return high[2 * part] > line ? look(2 * part, line) + seen[2 * part + 1] : look(2 * part + 1, line);
  };
  const join = (i) => { seen[i] = seen[2 * i] + look(2 * i + 1, high[2 * i]); high[i] = Math.max(high[2 * i], high[2 * i + 1]); };
  for (let i = size - 1; i > 0; i--) join(i);
  return changes.map(([place, height]) => {
    let i = size + place;
    high[i] = height;
    while (i > 1) join(i >>= 1);
    return seen[1];
  });
}
`,
    },
    {
      name: 'Forgets what stands behind',
      js: `
function visiblePillars(heights, changes) {
  let size = 1;
  while (size < heights.length) size *= 2;
  const high = Array(2 * size).fill(0), seen = Array(2 * size).fill(1);
  heights.forEach((h, i) => { high[size + i] = h; });
  const look = (part, line) => {
    if (high[part] <= line) return 0;
    if (part >= size) return 1;
    return high[2 * part] > line ? look(2 * part, line) : look(2 * part + 1, line);
  };
  const join = (i) => { seen[i] = seen[2 * i] + look(2 * i + 1, high[2 * i]); high[i] = Math.max(high[2 * i], high[2 * i + 1]); };
  for (let i = size - 1; i > 0; i--) join(i);
  return changes.map(([place, height]) => {
    let i = size + place;
    high[i] = height;
    while (i > 1) join(i >>= 1);
    return seen[1];
  });
}
`,
    },
    {
      name: 'Forgets the earlier changes',
      js: `
function visiblePillars(heights, changes) {
  return changes.map(([i, height]) => {
    let highest = 0, count = 0;
    heights.forEach((h, k) => {
      const now = k === i ? height : h;
      if (now > highest) { highest = now; count++; }
    });
    return count;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up both halves', text: 'The right half was counted by somebody who stands right before it. From the far left some of its low pillars are hidden, even if its highest one is not.', wrong: 'Takes the whole right half if it is higher', shows: { heights: [4, 1, 3, 6], changes: [[1, 2]] } },
    { title: 'Reading the right child instead of the difference', text: 'What is seen behind a left piece is `seen[part] − seen[left]`. The count of the right child itself was made without the left piece in front of it, and is often too large.', wrong: 'Adds the right child as it stands alone', shows: { heights: [1, 1, 1, 1, 7, 9, 3, 4], changes: [[0, 2]] } },
    { title: 'Walking into both children', text: 'If the walk asks both halves at each level, it visits every pillar below. One of the two is always settled: below the line, or known from before.' },
    { title: 'Counting a pillar that is only as high', text: 'Higher means `>` at every place: in the walk, and when the right half is compared with the line.', wrong: 'Counts equal heights as seen', shows: { heights: [7, 2], changes: [[1, 7]] } },
    { title: 'Looking at the neighbour only', text: 'A pillar can be higher than the one before it and still be hidden by one further left.', wrong: 'Compares only with the pillar before', shows: { heights: [6, 1, 4], changes: [[1, 2]] } },
  ],
  questions: [
    { q: 'Why is it log² n and not log n?', a: 'A change joins one part on each level, and each join walks down through the levels below it: 1 + 2 + … + 18 = 171 steps for 200,000 pillars. In practice less, because a join without anything above the line ends at once.' },
    { q: 'Does building the tree take n · log² n steps?', a: 'No. A part with k pillars takes at most log k steps to join, and most parts are tiny. Added up over all parts that is about 2n.' },
    { q: 'Can the same tree count what is seen from the right?', a: 'Yes, as a mirror image: the walk goes down in the left half with the highest pillar of the right half as the line. Both counts can live in one tree.' },
    { q: 'And what if you stand in the middle, before pillar p?', a: 'Collect the parts that cover p to the end, from left to right. Carry the highest pillar so far as the line, and ask each part with the same walk. That is log² n again.' },
    { q: 'Why not keep a list of the visible pillars?', a: 'One change can hide or show nearly all of them, as when the first pillar grows and shrinks in turn. Then the list alone costs n steps each time.' },
  ],
  related: ['best-stretch-inside-a-range', 'largest-rectangle-under-a-skyline', 'winner-after-one-change', 'first-place-with-a-large-enough-value'],
}
