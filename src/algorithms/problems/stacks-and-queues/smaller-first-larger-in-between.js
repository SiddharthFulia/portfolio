const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

// n different heights in which the pattern never occurs: what stands before the
// highest one is always higher than what stands behind it
function never(r, n) {
  const out = Array(n).fill(0), todo = [[0, n, 0]]
  while (todo.length) {
    const [a, b, low] = todo.pop()
    if (a >= b) continue
    const top = r.int(a, b - 1), behind = b - top - 1
    out[top] = low + b - a - 1
    todo.push([a, top, low + behind], [top + 1, b, low])
  }
  return out
}

export default {
  rank: 739,
  title: 'Low, high, middle in this order',
  also: ['132 pattern', 'one three two pattern', 'low high mid subsequence'],
  level: 'medium',
  tags: ['stack', 'monotonic stack'],
  topics: ['stacks'],
  about: 'A balloon rises from low to high and later sinks, but not all the way back. Does the list of its heights hold such a moment?',

  task: [
    'A hot-air balloon writes down its height once a minute, and `heights` holds these numbers in order. At home the pilot says: “We were low, then we were high up, and after that we were somewhere in between.”',
    'Can that be true? Return `true` if there are three minutes, one after the other but not always neighbours, so that the second height is the highest of the three and the third one lies above the first and below the second. Otherwise return `false`. Equal heights do not count as in between.',
  ],
  call: {
    name: 'lowHighMiddle',
    takes: { heights: { type: 'int[]', label: 'Height each minute', least: 0, upTo: 50000, most: 10, min: 0, max: 1000000000 } },
    gives: 'bool',
  },
  examples: [
    { in: { heights: [7, 9, 4, 6, 3, 5, 10, 1] }, out: true, why: 'Low 4, then high 6, and later 5 lies in between. It is the only way.' },
    { in: { heights: [6, 9, 2, 3, 8] }, out: true, why: 'Low 6, high 9, in between 8. The 2 and the 3 on the way do not matter.' },
    { in: { heights: [2, 4, 4, 7, 9] }, out: false, why: 'The balloon only rises. After a high height nothing lower comes.' },
    { in: { heights: [5, 8, 5] }, out: false, why: 'It sinks back to exactly 5, so the last height is not above the first one.' },
  ],
  limits: [
    { is: '0 to 50,000 heights', so: 'That is more than 20 million million ways to choose three of them. Even all pairs are over a billion.' },
    { is: 'Heights from 0 to 1,000,000,000', so: 'Too many to mark each height in a table. All that counts is which of two is higher.' },
  ],
  hints: [
    'Take one height as the high one. Which low one before it would you choose, if you may choose freely?',
    'Now begin at the back. For a high one that you take, which of the lower heights behind it is the best for the place in between?',
    'Walk from the right and keep heights on a stack. When a higher one comes and throws some of them off, you have found pairs of a high one and one in between. Which one of those is worth remembering?',
  ],
  asks: {
    views: { heights: { type: 'row', bars: true, label: 'heights' } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, heights: { cells: heights, tone } })
      yield draw('One bar for each minute. We look for low, then high, then something in between.')
      yield draw('Low 7 and high 9 come in the right order. But behind them nothing lies between 7 and 9.', { kept: [0], pair: [1] })
      yield draw('The lowest height of all is 1. It stands at the end, so nothing can come after it.', { bad: [7] })
      yield draw('The highest height of all is 10. Only the 1 comes after it, and nothing is lower than that.', { bad: [6], gone: [7] })
      yield draw('Low 4, high 6, and later 5: lower than 6 and higher than 4. That is what we look for.', { kept: [2], pair: [3], good: [5] })
      yield draw('The 3 stands between them and does not matter. The three need not be neighbours. The answer is true.', { kept: [2], pair: [3], good: [5], gone: [4] })
    },
  },
  cases: [
    { name: 'No heights', in: { heights: [] } },
    { name: 'The shortest one that fits', in: { heights: [1, 3, 2] } },
    { name: 'High, low, middle', in: { heights: [3, 1, 2] } },
    { name: 'Only sinking', in: { heights: [9, 7, 4, 2] } },
    { name: 'Only the oldest gap fits', in: { heights: [6, 9, 3, 5, 1, 2, 7] } },
    { name: 'Two could lie in between, and a low end', in: { heights: [4, 9, 5, 7, 2] } },
    { name: 'Everything equal', in: { heights: [4, 4, 4, 4] } },
    { name: 'Back to the low one, never above it', in: { heights: [5, 9, 1, 5, 0, 1] } },
    { name: 'First and last minute', in: { heights: [2, 8, 8, 8, 2, 1, 3] } },
    { name: 'Largest heights', in: { heights: [0, 1000000000, 999999999] } },
    { name: 'Two of the same height round a hill', in: { heights: [4, 5, 4] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 9)) {
    if (n < 10 && r.chance(0.3)) return { heights: r.ints(n, 0, 9) }
    const heights = never(r, n)
    if (n && r.chance(0.5)) heights[r.int(0, n - 1)] = r.int(0, n)
    return { heights: r.chance(0.3) ? heights.map((h) => h >> 1) : heights }
  },
  worst: (n) => ({ heights: range(1, n + 1) }),

  approaches: [
    {
      id: 'every-three-minutes',
      name: 'Try every three minutes',
      time: 'O(n³)', space: 'O(1)',
      cost: 'Three loops inside each other. Already 1,000 heights have 166 million ways to choose three of them.',
      idea: [
        'Take each height as the low one, and each higher one behind it as the high one. Then look through everything behind the high one for a height that lies between the two.',
        'As soon as one fits, the answer is true. If none ever fits, it is false.',
      ],
      right: 'Every choice of three minutes in the right order is looked at, unless the first two do not fit already. So no way can be missed, and what is found is checked against the rule itself.',
      use: 'For very short lists, and to check the faster ways.',
      views: { heights: { type: 'row', bars: true, label: 'heights' } },
      *steps({ heights }) {
        const n = heights.length, draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, heights: { cells: heights, tone } })
        yield draw([], n < 3 ? 'There are fewer than three heights, so the answer is false.' : 'First choose a low one, then a higher one behind it. Only then look for the third.')
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          if (heights[j] <= heights[i]) continue
          const low = heights[i], high = heights[j], vars = { low, high }
          const k = range(j + 1, n).find((k) => heights[k] > low && heights[k] < high)
          if (k !== undefined) {
            yield draw('look', `Low ${low}, high ${high}. Behind them comes ${heights[k]}, and that lies in between. The answer is true.`, { kept: [i], pair: [j], gone: range(j + 1, k), good: [k] }, vars)
            return true
          }
          yield draw(j + 1 < n ? 'look' : [], j + 1 < n ? `Low ${low}, high ${high}. Behind them nothing lies between ${low} and ${high}.` : `Low ${low}, high ${high}. Behind them nothing comes any more.`, { kept: [i], pair: [j], gone: range(j + 1, n) }, vars)
        }
        if (n >= 3) yield draw('end', 'Every low one was tried with every higher one behind it. Nothing fits, so the answer is false.', { bad: range(0, n) })
        return false
      },
      code: {
        python: `
def low_high_middle(heights):
    n = len(heights)
    for i in range(n):
        for j in range(i + 1, n):
            if heights[j] > heights[i]:
                for k in range(j + 1, n):
                    if heights[i] < heights[k] < heights[j]:   #@ look
                        return True
    return False                                   #@ end
`,
        js: `
function lowHighMiddle(heights) {
  const n = heights.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const low = heights[i], high = heights[j];
      if (high <= low) continue;
      for (let k = j + 1; k < n; k++) {
        if (heights[k] > low && heights[k] < high) return true;   //@ look
      }
    }
  }
  return false;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean lowHighMiddle(int[] heights) {
    int n = heights.length;
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        int low = heights[i], high = heights[j];
        if (high <= low) continue;
        for (int k = j + 1; k < n; k++) {
          if (heights[k] > low && heights[k] < high) return true;   //@ look
        }
      }
    }
    return false;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool lowHighMiddle(const vector<int>& heights) {
  int n = heights.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      int low = heights[i], high = heights[j];
      if (high <= low) continue;
      for (int k = j + 1; k < n; k++) {
        if (heights[k] > low && heights[k] < high) return true;   //@ look
      }
    }
  }
  return false;                                    //@ end
}
`,
      },
    },
    {
      id: 'lowest-one-so-far',
      name: 'Always take the lowest one so far',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first loop is gone, because one number replaces it. For each high one the part behind it is still walked through.',
      idea: [
        'Go through the list from the left. Each height plays the high one for once. For the low one there is nothing to choose: the lowest of all heights before it is the best.',
        'So keep the lowest one so far. If the height at hand is higher, look behind it for one that lies between the two.',
      ],
      right: 'A lower low one makes the gap wider and never narrower. Whatever fits between some low one and the high one also fits between the lowest one and the high one. So nothing is lost if only the lowest is tried.',
      use: 'For a few thousand heights. The thought “which one would I choose freely” is the first half of the fast way.',
      views: { heights: { type: 'row', bars: true, label: 'heights' } },
      *steps({ heights }) {
        const n = heights.length, draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, heights: { cells: heights, tone } })
        if (!n) { yield draw('begin', 'There are no heights, so the answer is false.'); return false }
        let p = 0
        yield draw('begin', `Keep the lowest height so far. At the beginning that is the first one, ${heights[0]}.`, { kept: [0] }, { low: heights[0] })
        for (let j = 1; j < n; j++) {
          const low = heights[p], high = heights[j]
          if (high <= low) {
            if (high < low) p = j
            yield draw('low', high < low ? `${high} is lower than ${low}. From now on it is the lowest one, because it leaves more room above it.` : `${high} is not higher than ${low}, so it cannot be the high one.`, { kept: [p], gone: range(0, j).filter((x) => x !== p) }, { low: heights[p] })
            continue
          }
          const k = range(j + 1, n).find((k) => heights[k] > low && heights[k] < high), gone = range(0, j).filter((x) => x !== p)
          if (k !== undefined) {
            yield draw('look', `${high} is the high one, ${low} the lowest before it. Behind them ${heights[k]} lies in between. The answer is true.`, { kept: [p], pair: [j], good: [k], gone }, { low, high })
            return true
          }
          yield draw(j + 1 < n ? 'look' : [], j + 1 < n ? `${high} is the high one, ${low} the lowest before it. Behind them nothing lies in between.` : `${high} is the high one, but nothing comes behind it.`, { kept: [p], pair: [j], gone }, { low, high })
        }
        yield draw('end', 'Every height has played the high one. Nothing fits, so the answer is false.', { bad: range(0, n) }, { low: heights[p] })
        return false
      },
      code: {
        python: `
def low_high_middle(heights):
    low = heights[0] if heights else 0             #@ begin
    for j, high in enumerate(heights):
        if high <= low:
            low = high                             #@ low
            continue
        if any(low < heights[k] < high for k in range(j + 1, len(heights))):   #@ look
            return True
    return False                                   #@ end
`,
        js: `
function lowHighMiddle(heights) {
  let low = heights[0];                            //@ begin
  for (let j = 1; j < heights.length; j++) {
    const high = heights[j];
    if (high <= low) {
      low = high;                                  //@ low
      continue;
    }
    for (let k = j + 1; k < heights.length; k++) {
      if (heights[k] > low && heights[k] < high) return true;   //@ look
    }
  }
  return false;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean lowHighMiddle(int[] heights) {
    int n = heights.length;
    int low = n > 0 ? heights[0] : 0;              //@ begin
    for (int j = 1; j < n; j++) {
      int high = heights[j];
      if (high <= low) {
        low = high;                                //@ low
        continue;
      }
      for (int k = j + 1; k < n; k++) {
        if (heights[k] > low && heights[k] < high) return true;   //@ look
      }
    }
    return false;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool lowHighMiddle(const vector<int>& heights) {
  int n = heights.size();
  int low = n > 0 ? heights[0] : 0;                //@ begin
  for (int j = 1; j < n; j++) {
    int high = heights[j];
    if (high <= low) {
      low = high;                                  //@ low
      continue;
    }
    for (int k = j + 1; k < n; k++) {
      if (heights[k] > low && heights[k] < high) return true;   //@ look
    }
  }
  return false;                                    //@ end
}
`,
      },
    },
    {
      id: 'stack-from-the-right',
      name: 'From the right, with the best one in between',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each height goes onto the stack once and is thrown off at most once. To find a low one takes a single comparison.',
      idea: [
        'Walk from the right. On the stack wait heights that have not had a higher one before them so far. The lowest lies on top.',
        'When a higher one comes, it throws off everything that is lower. Each height thrown off has now found **a high one before it**, so it can be the one in between. Remember the highest of them, because it leaves the most room for a low one.',
        'So the search for all three ends with one question at each height: is it lower than the one we remember? If yes, it is the low one.',
      ],
      right: 'If the answer is true, there is a high one with a lower one behind it, and a low one before both. When the walk gets to the high one, it throws that lower one off, if this has not happened before. From then on the height remembered is at least as high. So the low one is below it and ends the search. The other way round, the height remembered always has a high one before it, so what is found is right.',
      use: 'The usual way. It shows a second use of a stack in order: what is thrown off matters here, not what stays.',
      views: { heights: { type: 'row', bars: true, label: 'heights' }, waiting: { type: 'stack', label: 'wait for a higher one before them' } },
      *steps({ heights }) {
        const n = heights.length, stack = []
        let best = -1
        const draw = (at, say, i, tone = {}, look) => ({ at, say, vars: best < 0 ? {} : { between: heights[best] }, heights: { cells: heights, at: i === undefined ? {} : { i }, tone: { kept: stack.filter((x) => x !== i), ...(best >= 0 && { good: [best] }), ...(i !== undefined && { now: [i] }), gone: range((i ?? n) + 1, n).filter((x) => x !== best && !stack.includes(x)), ...tone } }, waiting: { cells: stack.map((x) => heights[x]), tone: look && stack.length ? { [look]: [stack.length - 1] } : {} } })
        yield draw('begin', n ? 'Walk from the right. No height is known yet that can be the one in between.' : 'There are no heights, so the answer is false.')
        for (let i = n - 1; i >= 0; i--) {
          const h = heights[i]
          if (best >= 0 && h < heights[best]) {
            const high = range(i + 1, best).findLast((x) => heights[x] > heights[best])
            yield draw('found', `${h} is lower than ${heights[best]}. So ${h} is the low one, ${heights[high]} the high one and ${heights[best]} lies in between. The answer is true.`, i, { kept: [i], now: [], pair: [high], gone: range(i + 1, n).filter((x) => x !== best && x !== high) })
            return true
          }
          const off = []
          while (stack.length && heights[stack.at(-1)] < h) off.push(stack.pop())
          const top = stack.length ? heights[stack.at(-1)] : null, first = best < 0
          if (off.length) best = off.at(-1)
          stack.push(i)
          const names = listed([...new Set(off.map((x) => heights[x]))])
          yield off.length
            ? draw(['higher', 'wait'], `${h} is higher than ${names} and throws ${off.length > 1 ? 'them' : 'it'} off. So ${off.length > 1 ? `each of them could lie in between. Remember the highest, ${heights[best]}.` : `${names} could lie in between. Remember it.`}`, i, {}, 'now')
            : draw('wait', top === null ? `${h} goes onto the stack. It waits for a higher one, further left.` : first ? `${h} is not higher than the ${top} on top. It goes on top and waits too.` : `${h} is not lower than ${heights[best]}, so it is not the low one. It is not higher than the ${top} on top either. So it waits.`, i, {}, 'now')
        }
        yield draw('end', best < 0 ? 'The walk is over. No height had a higher one before it, so the answer is false.' : `The walk is over. No height was lower than the one remembered at that time. The answer is false.`)
        return false
      },
      code: {
        python: `
def low_high_middle(heights):
    waiting = []                                   #@ begin
    between = -1                                   #@ begin
    for height in reversed(heights):
        if height < between:
            return True                            #@ found
        while waiting and waiting[-1] < height:
            between = waiting.pop()                #@ higher
        waiting.append(height)                     #@ wait
    return False                                   #@ end
`,
        js: `
function lowHighMiddle(heights) {
  const waiting = [];                              //@ begin
  let between = -1;                                //@ begin
  for (let i = heights.length - 1; i >= 0; i--) {
    const height = heights[i];
    if (height < between) return true;             //@ found
    while (waiting.at(-1) < height) {
      between = waiting.pop();                     //@ higher
    }
    waiting.push(height);                          //@ wait
  }
  return false;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean lowHighMiddle(int[] heights) {
    Deque<Integer> waiting = new ArrayDeque<>();   //@ begin
    int between = -1;                              //@ begin
    for (int i = heights.length - 1; i >= 0; i--) {
      int height = heights[i];
      if (height < between) return true;           //@ found
      while (!waiting.isEmpty() && waiting.peek() < height) {
        between = waiting.pop();                   //@ higher
      }
      waiting.push(height);                        //@ wait
    }
    return false;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool lowHighMiddle(const vector<int>& heights) {
  vector<int> waiting;                             //@ begin
  int between = -1;                                //@ begin
  for (int i = (int)heights.size() - 1; i >= 0; i--) {
    int height = heights[i];
    if (height < between) return true;             //@ found
    while (!waiting.empty() && waiting.back() < height) {
      between = waiting.back();                    //@ higher
      waiting.pop_back();
    }
    waiting.push_back(height);                     //@ wait
  }
  return false;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the lowest and the highest of all',
      js: `
function lowHighMiddle(heights) {
  let low = 0, high = 0;
  for (let i = 1; i < heights.length; i++) {
    if (heights[i] < heights[low]) low = i;
    if (heights[i] > heights[high]) high = i;
  }
  if (low >= high) return false;
  return heights.slice(high + 1).some((x) => x > heights[low] && x < heights[high]);
}
`,
    },
    {
      name: 'Forgets the old pair when a lower one comes',
      js: `
function lowHighMiddle(heights) {
  let low = Infinity, high = -1;
  for (const height of heights) {
    if (height < low) { low = height; high = -1; }
    else if (height > high) high = height;
    else if (height > low && height < high) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Keeps the first one that was thrown off',
      js: `
function lowHighMiddle(heights) {
  const waiting = [];
  let between = -1;
  for (let i = heights.length - 1; i >= 0; i--) {
    if (heights[i] < between) return true;
    while (waiting.at(-1) < heights[i]) {
      const off = waiting.pop();
      if (between < 0) between = off;
    }
    waiting.push(heights[i]);
  }
  return false;
}
`,
    },
    {
      name: 'Counts an equal height as in between',
      js: `
function lowHighMiddle(heights) {
  const waiting = [];
  let between = -1;
  for (let i = heights.length - 1; i >= 0; i--) {
    if (heights[i] <= between) return true;
    while (waiting.at(-1) < heights[i]) between = waiting.pop();
    waiting.push(heights[i]);
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the lowest and the highest of all', text: 'They may stand in the wrong order, or right at the end where nothing comes after them. The right pair can lie in a small wave somewhere in the list.', wrong: 'Takes the lowest and the highest of all', shows: { heights: [4, 6, 5, 9] } },
    { title: 'Throwing an old gap away', text: 'From the left, a new lowest height does not make the older pair of low and high useless. A later height may still fall into the old gap.', wrong: 'Forgets the old pair when a lower one comes', shows: { heights: [5, 8, 1, 6] } },
    { title: 'Not remembering the highest', text: 'Several heights can lie in between. A low one has it easiest with the highest of them, so each later one that is thrown off takes the place of the one before.', wrong: 'Keeps the first one that was thrown off', shows: { heights: [3, 7, 5, 6, 1] } },
    { title: 'Letting equal heights count', text: 'In between means above the low one and below the high one. With `<=` in place of `<` a balloon that comes back to exactly the same height is counted.', wrong: 'Counts an equal height as in between', shows: { heights: [4, 6, 4] } },
  ],
  questions: [
    { q: 'Why does the walk go from the right?', a: 'Because one number is then enough. All pairs of a high one and one in between that were found can be replaced by the best one in between. From the left you know pairs of low and high instead, and there a wide gap and a high gap can both be useful, so you have to keep several.' },
    { q: 'Why is the last one thrown off always the highest so far?', a: 'A height that is lower than the one remembered ends the search at once. So everything that is still on the stack is at least as high as it. What is thrown off later comes from there, so the number never gets smaller.' },
    { q: 'Can it be done from the left as well?', a: 'Yes, with a stack of gaps, each from a low height up to a higher one after it. A height that falls into a gap is the answer. A height above some gaps joins them to one large gap. That way you can say after each new minute whether it has happened by now.' },
    { q: 'What if the three minutes themselves are asked for?', a: 'Put places on the stack and not heights. For the one in between, remember its place and also the place of the height that threw it off. That one is the high one. When a low one comes, all three are known.' },
  ],
  related: ['next-larger-value-to-the-right', 'sum-of-all-stretch-minimums', 'can-this-be-the-order-of-leaving'],
}
