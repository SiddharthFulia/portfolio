const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const partsOf = (n) => `${n} ${n === 1 ? 'part' : 'parts'}`
const stagesOf = (n) => `${n} ${n === 1 ? 'stage' : 'stages'}`
const between = (a, b) => (a === b ? `at camp ${a}` : b === a + 1 ? `at camp ${a} or ${b}` : `at the camps ${a} to ${b}`)
// The table for a picture: a dash where no way leads, empty where nothing is known yet
const drawn = (best, upTo = best.length - 1) => best.map((b, i) => (i > upTo ? null : b < 0 ? '–' : b))

export default {
  rank: 4022,
  title: 'Split a hike into few even stages',
  also: ['strip partition with minimum length', 'fewest segments with bounded max minus min', 'split an array into pieces with a limited spread'],
  level: 'hard',
  sections: ['dp-sequences', 'stacks-and-queues'],
  parts: { 'sliding-window': 'window-with-a-table', 'dp-sequences': 'split-a-string', 'stacks-and-queues': 'simulate' },
  tags: ['sliding window', 'queue', 'dynamic programming', 'breadth-first search'],
  topics: ['queues', 'arrays'],
  about: 'Split a row of heights into the fewest stages. Each needs a least length, and its heights may differ by only so much.',

  task: [
    'A hiking club plans a walk of several days. The way has parts of equal length, and `heights` says how high each part lies, in the order in which they are walked. Between any two parts there is a camp where a day can end.',
    'What is walked in one day is a stage. A stage needs at least `least` parts, and its highest and its lowest part may differ by at most `spread`, so that nobody has to climb much. The stages follow each other without a gap, and together they make up the whole way.',
    'Return the fewest stages the club can plan, or -1 if it can’t be done.',
  ],
  call: {
    name: 'fewestStages',
    takes: {
      heights: { type: 'int[]', label: 'Height of each part', min: 1, max: 1000000, least: 1, upTo: 100000, most: 10 },
      spread: { type: 'int', label: 'Largest difference in a stage', min: 0, max: 1000000 },
      least: { type: 'int', label: 'Fewest parts in a stage', min: 1, max: 100000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { heights: [5, 7, 4, 6, 9, 8, 7, 5, 8], spread: 3, least: 3 }, out: 3, why: 'The stages 5, 7, 4 and 6, 9, 8 and 7, 5, 8 are all even enough. With 5, 7, 4, 6 on the first day and 9, 8, 7 on the second, only two parts would be left.' },
    { in: { heights: [4, 4, 9, 4, 4], spread: 4, least: 2 }, out: -1, why: 'The 9 fits to neither neighbour, and a stage of one part is too short.' },
    { in: { heights: [2, 2, 3, 3, 8], spread: 1, least: 1 }, out: 2, why: 'Here a single part may be a stage: 2, 2, 3, 3 and 8.' },
  ],
  limits: [
    { is: '1 to 100,000 parts', so: 'If the whole way is even, each of its 5 billion stretches is a possible stage.' },
    { is: 'Heights from 1 to 1,000,000, spread from 0 to 1,000,000', so: 'With a spread of 0 a stage is flat, all its parts lie equally high.' },
    { is: 'Least length from 1 to 100,000', so: 'It can be larger than the whole way. Then the answer is -1.' },
  ],
  hints: [
    'Look at the last stage only. If you knew the fewest stages for every shorter beginning of the way, which of these numbers would you need?',
    'The last stage may begin in one stretch of camps: not too near, because of its least length, and not too far back, because of the spread. How do both ends of this stretch move when the way gets one part longer?',
    'Both ends only move forward. So three queues are enough: for the lowest part, for the highest one and for the best camp to begin at.',
  ],
  asks: {
    views: { heights: { type: 'row', bars: true, label: 'height of each part' } },
    *steps({ heights }) {
      const draw = (say, tone = {}, span = {}) => ({ say, heights: { cells: heights, tone, span } })
      yield draw('A way of nine parts. A stage needs at least three of them, at most 3 apart in height.')
      yield draw('5, 7, 4, 6 is a good first day: between 4 and 7 the difference is 3.', { good: [0, 1, 2, 3] }, { stage: [0, 3] })
      yield draw('With the 9 it is not. From 4 to 9 the difference is 5.', { bad: [2, 4] }, { stage: [0, 4] })
      yield draw('After 5, 7, 4, 6 and 9, 8, 7 two parts are left. They are too few for a stage.', { kept: range(0, 7), bad: [7, 8] }, { one: [0, 3], two: [4, 6], rest: [7, 8] })
      yield draw('End the first day earlier, and it works: three stages of three. Fewer are not possible, so return 3.', { good: range(0, 9) }, { one: [0, 2], two: [3, 5], three: [6, 8] })
    },
  },
  hidden: [
    { name: 'One part', in: { heights: [7], spread: 0, least: 1 }, breaks: 'A table that begins with the first part. It has to begin in front of it, with 0 stages for nothing.' },
    { name: 'Shorter than one stage', in: { heights: [4, 4], spread: 3, least: 3 }, breaks: 'Counting what is left over as a stage. Both parts fit together, but three are needed.', catches: ['Lets the last stage be too short'] },
    { name: 'The longest first stage is a trap', in: { heights: [5, 5, 5, 7, 9], spread: 2, least: 2 }, breaks: 'Walking as far as possible on the first day. 5, 5, 5, 7 leaves a single 9, but 5, 5, 5 and 7, 9 works.', catches: ['Walks as far as possible each day'] },
    { name: 'A camp that no way leads to', in: { heights: [1, 1, 8, 1, 1], spread: 1, least: 2 }, breaks: 'Going on from a camp that can’t be reached. Behind the 8 nothing may begin.', catches: ['Goes on from camps nobody can reach'] },
    { name: 'Higher step by step', in: { heights: [1, 2, 3, 4, 5, 6], spread: 1, least: 2 }, breaks: 'Comparing neighbours only. Each step is small, but the whole way climbs from 1 to 6.', catches: ['Compares neighbours only'] },
    { name: 'A high beginning', in: { heights: [9, 1, 2, 1, 2], spread: 1, least: 1 }, breaks: 'Dragging the 9 along. Once the stage begins behind it, it must not count any more.', catches: ['Drags the highest part along'] },
    { name: 'Exactly as much as allowed', in: { heights: [1, 4, 1, 4], spread: 3, least: 4 }, breaks: 'Asking for less than the spread. A difference of exactly 3 is still allowed, and so are exactly four parts.' },
    { name: 'The best camp is too far back', in: { heights: [1, 5, 5, 5], spread: 2, least: 1 }, breaks: 'Keeping the camp with the smallest number although the stage would reach over the climb from 1 to 5.', catches: ['Begins a stage too far back'] },
    { name: 'One part too many', in: { heights: [6, 6, 6, 1], spread: 2, least: 2 }, breaks: 'Returning the stages planned so far. The low part at the end is left over, and that is not allowed.', catches: ['Lets the last stage be too short'] },
    { name: 'Largest size, up and down by chance', size: 100000, make: 'random', breaks: 'Small slips in the queues. Stages are about 17 parts long here, and there are many equally good camps.', catches: ['Begins a stage too far back', 'Drags the highest part along'] },
    { name: 'Largest size, the trap 20,000 times', size: 100000, make: (r, n) => ({ heights: range(0, n).map((i) => [5, 5, 5, 7, 9][i % 5]), spread: 2, least: 2 }), want: ({ heights }) => (heights.length / 5) * 2, breaks: 'Walking as far as possible and mending only the last camp. Here every second day has to end early.', catches: ['Walks as far as possible each day'] },
    { name: 'Largest size, all equal', size: 100000, make: (r, n) => ({ heights: Array(n).fill(1000000), spread: 0, least: 1 }), want: () => 1, breaks: 'Going back over the whole way for each of its 100,000 camps.', catches: ['every-last-stage'] },
    { name: 'Largest size, two long climbs', size: 100000, make: (r, n) => ({ heights: range(1, n + 1), spread: (n >> 1) - 1, least: n >> 2 }), want: () => 2, breaks: 'Going back as far as the spread allows. For half of the camps that is 50,000 parts.', catches: ['every-last-stage', 'Compares neighbours only'] },
    { name: 'Largest size, one bad part at the end', size: 100000, make: (r, n) => ({ heights: [...r.ints(n - 1, 1, 1000), 5000], spread: 1000, least: 2 }), want: () => -1, breaks: 'An answer read from the last camp that could be reached. The last part can’t be in any stage.', catches: ['Lets the last stage be too short', 'every-last-stage'] },
    { name: 'Largest size, one stage or none', size: 100000, make: (r, n) => ({ heights: r.ints(n, 1, 1000000), spread: 1000000, least: n }), want: () => 1, breaks: 'A least length that is off by one. All 100,000 parts are needed for the only stage.', catches: ['every-last-stage'] },
  ],
  random(r, n = r.int(1, 10)) {
    if (n <= 10) return { heights: r.ints(n, 1, r.pick([3, 6, 9])), spread: r.int(0, 4), least: r.pick([1, 1, 2, 2, 3]) }
    const heights = [500]
    while (heights.length < n) heights.push(Math.min(1000, Math.max(1, heights.at(-1) + r.int(-7, 7))))
    return { heights, spread: 20, least: 3 }
  },
  worst: (n) => ({ heights: Array.from({ length: n }, (_, i) => 1 + ((i * 7919) % 1000)), spread: 1000, least: 1 }),

  approaches: [
    {
      id: 'every-last-stage',
      name: 'Try every beginning of the last stage',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From every camp you go back over all parts that can be in the last stage. On a flat way that is all of them, about n² / 2 steps.',
      idea: [
        'Number the camps: camp 0 is the start, and camp `end` lies behind the first `end` parts. Let `best[end]` be the fewest stages for the way up to there, and -1 if it can’t be done.',
        'For a camp, try all last stages: go back part by part, and keep the lowest and the highest on the way. Stop when they are too far apart. Where the stage is long enough and the camp in front of it can be reached, it makes one stage more than that camp needs.',
      ],
      right: 'Every plan up to a camp has a last stage, and what lies in front of it is split in some way too. If that beginning had more stages than needed, you could plan it better. So the best plan is the best beginning and one more stage, and all beginnings are tried.',
      use: 'Good when stages are short, because the walk back stops early. And the table is the same that the quick way fills.',
      views: { heights: { type: 'row', bars: true, label: 'height of each part' }, best: { type: 'row', label: 'best: fewest stages up to this camp' } },
      *steps({ heights, spread, least }) {
        const n = heights.length, best = Array(n + 1).fill(-1)
        best[0] = 0
        yield { at: 'begin', say: 'Camp 0 is the start. Nothing lies in front of it, so it needs 0 stages.', vars: { spread, least }, heights: { cells: heights }, best: { cells: drawn(best, 0), tone: { now: [0] } } }
        for (let end = 1; end <= n; end++) {
          let low = heights[end - 1], high = low, start = end
          while (start > 0) {
            const a = Math.min(low, heights[start - 1]), b = Math.max(high, heights[start - 1])
            if (b - a > spread) break
            low = a; high = b; start--
          }
          const starts = range(start, end - least + 1), open = starts.filter((s) => best[s] >= 0)
          if (open.length) best[end] = Math.min(...open.map((s) => best[s])) + 1
          const stop = start > 0 ? `Back from camp ${end} to camp ${start}, the ${heights[start - 1]} before it does not fit.` : `Back from camp ${end} to the start, all fits.`
          const from = open.find((s) => best[s] === best[end] - 1)
          const then = !starts.length ? `That is no stage of ${least} yet.` : !open.length ? `A last stage could begin ${between(starts[0], starts.at(-1))}, but no way leads there.` : `The best beginning is camp ${from} with ${best[from]}, so ${stagesOf(best[end])}.`
          yield { at: ['walk', ...(open.length ? ['best'] : [])], say: `${stop} ${then}`, vars: { end, low, high }, heights: { cells: heights, span: open.length ? { stage: [from, end - 1] } : {}, tone: { [open.length ? 'good' : 'now']: range(open.length ? from : start, end), kept: open.length ? range(start, from) : [], bad: start > 0 ? [start - 1] : [] } }, best: { cells: drawn(best, end), tone: { pair: open, [best[end] < 0 ? 'bad' : 'good']: [end] } } }
        }
        yield { at: 'end', say: best[n] < 0 ? 'No way leads to the last camp, so return -1.' : `At the last camp stands ${best[n]}, the fewest stages for the whole way.`, vars: {}, heights: { cells: heights }, best: { cells: drawn(best), tone: { good: [n] } } }
        return best[n]
      },
      code: {
        python: `
def fewest_stages(heights, spread, least):
    n = len(heights)
    best = [0] + [-1] * n                        #@ begin
    for end in range(1, n + 1):
        low = high = heights[end - 1]            #@ walk
        for start in range(end - 1, -1, -1):     #@ walk
            low = min(low, heights[start])       #@ walk
            high = max(high, heights[start])     #@ walk
            if high - low > spread:              #@ walk
                break
            if end - start < least or best[start] < 0:  #@ walk
                continue
            if best[end] < 0 or best[start] + 1 < best[end]:
                best[end] = best[start] + 1      #@ best
    return best[n]                               #@ end
`,
        js: `
function fewestStages(heights, spread, least) {
  const n = heights.length, best = new Array(n + 1).fill(-1);  //@ begin
  best[0] = 0;                                       //@ begin
  for (let end = 1; end <= n; end++) {
    let low = heights[end - 1], high = low;          //@ walk
    for (let start = end - 1; start >= 0; start--) {  //@ walk
      if (heights[start] < low) low = heights[start];  //@ walk
      if (heights[start] > high) high = heights[start];  //@ walk
      if (high - low > spread) break;                //@ walk
      if (end - start < least || best[start] < 0) continue;  //@ walk
      if (best[end] < 0 || best[start] + 1 < best[end]) {
        best[end] = best[start] + 1;                 //@ best
      }
    }
  }
  return best[n];                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestStages(int[] heights, int spread, int least) {
    int n = heights.length;
    int[] best = new int[n + 1];                     //@ begin
    Arrays.fill(best, -1);                           //@ begin
    best[0] = 0;                                     //@ begin
    for (int end = 1; end <= n; end++) {
      int low = heights[end - 1], high = low;        //@ walk
      for (int start = end - 1; start >= 0; start--) {  //@ walk
        low = Math.min(low, heights[start]);         //@ walk
        high = Math.max(high, heights[start]);       //@ walk
        if (high - low > spread) break;              //@ walk
        if (end - start < least || best[start] < 0) continue;  //@ walk
        if (best[end] < 0 || best[start] + 1 < best[end]) {
          best[end] = best[start] + 1;               //@ best
        }
      }
    }
    return best[n];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestStages(const vector<int>& heights, int spread, int least) {
  int n = heights.size();
  vector<int> best(n + 1, -1);                       //@ begin
  best[0] = 0;                                       //@ begin
  for (int end = 1; end <= n; end++) {
    int low = heights[end - 1], high = low;          //@ walk
    for (int start = end - 1; start >= 0; start--) {  //@ walk
      low = min(low, heights[start]);                //@ walk
      high = max(high, heights[start]);              //@ walk
      if (high - low > spread) break;                //@ walk
      if (end - start < least || best[start] < 0) continue;  //@ walk
      if (best[end] < 0 || best[start] + 1 < best[end]) {
        best[end] = best[start] + 1;                 //@ best
      }
    }
  }
  return best[n];                                    //@ end
}
`,
      },
    },
    {
      id: 'jump-in-rounds',
      name: 'Jump from camp to camp in rounds',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The window finds the reach of all camps in one walk. In the rounds each camp is reached for the first time once. Skipping the others takes log n steps on average at most, mostly one or two.',
      idea: [
        'Turn it round: where can a stage **end** that begins at a given camp? Not before `least` parts, and not behind the last part that still fits. A window with the lowest and the highest part inside gives this last end for all camps.',
        'So a stage is a jump from one camp to another. Go in rounds: first all camps that one stage reaches, then those that need two, and so on. The first time a camp is reached is also the one with the fewest stages.',
        'A camp that has been reached never has to be looked at again. So each points to the next one that may still be open.',
      ],
      right: 'The queue takes the camps in the order of their rounds. If a camp could be reached with fewer stages, the camp before it would have been taken out earlier and would have claimed it. All ends between the nearest and the farthest are allowed, because the beginning of an even stage is even too.',
      use: 'When you want to see it as a network of ways, or when stages have different prices later on. Then a search for cheapest ways takes the place of the rounds.',
      views: { heights: { type: 'row', bars: true, label: 'height of each part' }, far: { type: 'row', label: 'far: last end for a stage from this camp' }, rounds: { type: 'row', label: 'stages needed up to this camp' } },
      *steps({ heights, spread, least }) {
        const n = heights.length, far = [], need = Array(n + 1).fill(null)
        for (let s = 0; s < n; s++) {
          let e = s, low = Infinity, high = -Infinity
          while (e < n && Math.max(high, heights[e]) - Math.min(low, heights[e]) <= spread) { low = Math.min(low, heights[e]); high = Math.max(high, heights[e]); e++ }
          far.push(e)
        }
        yield { at: 'reach', say: `A window goes over the way once. From camp 0 a stage can reach camp ${far[0]}${far[0] < n ? `, the ${heights[far[0]]} behind it is too far off` : ', the last one'}. So it is done for every camp.`, vars: { spread, least }, heights: { cells: heights, span: { stage: [0, far[0] - 1] }, tone: { good: range(0, far[0]), bad: far[0] < n ? [far[0]] : [] } }, far: { cells: [...far, null], tone: { good: [0] } }, rounds: { cells: [...need] } }
        need[0] = 0
        const queue = [0]
        yield { at: 'begin', say: 'Camp 0 is reached without any stage. The rounds begin there.', rounds: { cells: [...need], tone: { now: [0] } }, heights: { cells: heights }, far: { cells: [...far, null] } }
        for (const s of queue) {
          if (s === n) continue
          const ends = range(s + least, far[s] + 1), fresh = ends.filter((e) => need[e] === null)
          for (const e of fresh) { need[e] = need[s] + 1; queue.push(e) }
          yield { at: ['take', ...(fresh.length ? ['claim'] : [])], say: `From camp ${s}, with ${stagesOf(need[s])}: ${!ends.length ? `a stage of ${least} would end at camp ${s + least}, but ${s + least > n ? 'the way is too short' : `${far[s]} is the last that fits`}.` : `a stage can end ${between(ends[0], ends.at(-1))}. ${!fresh.length ? 'Reached already.' : `New: ${fresh.join(' and ')}, with ${stagesOf(need[s] + 1)}.`}`}`, vars: { start: s }, heights: { cells: heights, span: ends.length ? { stage: [s, far[s] - 1] } : {}, tone: { good: ends.length ? range(s, s + least) : [], pair: ends.length ? range(s + least, far[s]) : [], now: ends.length ? [] : range(s, far[s]) } }, far: { cells: [...far, null], tone: { now: [s] } }, rounds: { cells: [...need], tone: { now: [s], good: fresh, kept: ends.filter((e) => !fresh.includes(e)) } } }
        }
        const answer = need[n] ?? -1
        yield { at: 'end', say: answer < 0 ? 'No camp is left to go on from, and the last one was not reached: return -1.' : `The last camp was reached in round ${answer}. So ${answer} is the fewest.`, vars: {}, heights: { cells: heights }, far: { cells: [...far, null] }, rounds: { cells: need.map((x) => x ?? '–'), tone: { good: [n] } } }
        return answer
      },
      code: {
        python: `
from collections import deque

def fewest_stages(heights, spread, least):
    n = len(heights)
    far, end = [0] * (n + 1), 0                          #@ reach
    lows, highs = deque(), deque()                       #@ reach
    for start in range(n):                               #@ reach
        while end < n:                                   #@ reach
            x = heights[end]                             #@ reach
            low = min(x, heights[lows[0]]) if lows else x  #@ reach
            high = max(x, heights[highs[0]]) if highs else x  #@ reach
            if high - low > spread:                      #@ reach
                break                                    #@ reach
            while lows and heights[lows[-1]] >= x:       #@ reach
                lows.pop()
            while highs and heights[highs[-1]] <= x:     #@ reach
                highs.pop()
            lows.append(end)                             #@ reach
            highs.append(end)                            #@ reach
            end += 1                                     #@ reach
        far[start] = end                                 #@ reach
        if lows[0] == start:                             #@ reach
            lows.popleft()                               #@ reach
        if highs[0] == start:                            #@ reach
            highs.popleft()                              #@ reach

    need, later = [-1] * (n + 1), list(range(n + 2))     #@ begin
    need[0], queue = 0, [0]                              #@ begin

    def still_open(e):
        while later[e] != e:
            later[e] = later[later[e]]
            e = later[e]
        return e

    for start in queue:
        e = still_open(min(start + least, n + 1))        #@ take
        while e <= far[start]:                           #@ take
            need[e] = need[start] + 1                    #@ claim
            later[e] = e + 1                             #@ claim
            queue.append(e)                              #@ claim
            e = still_open(e)                            #@ claim
    return need[n]                                       #@ end
`,
        js: `
function fewestStages(heights, spread, least) {
  const n = heights.length, far = reach(heights, spread);    //@ reach
  const need = new Array(n + 1).fill(-1), later = [], queue = [0];  //@ begin
  for (let e = 0; e <= n + 1; e++) later.push(e);            //@ begin
  need[0] = 0;                                               //@ begin
  const open = (e) => {
    while (later[e] !== e) {
      later[e] = later[later[e]];
      e = later[e];
    }
    return e;
  };
  for (const start of queue) {
    let e = open(Math.min(start + least, n + 1));            //@ take
    while (e <= far[start]) {                                //@ take
      need[e] = need[start] + 1;                             //@ claim
      later[e] = e + 1;                                      //@ claim
      queue.push(e);                                         //@ claim
      e = open(e);                                           //@ claim
    }
  }
  return need[n];                                            //@ end
}

// For each camp, the last camp at which a stage from there can end
function reach(heights, spread) {
  const n = heights.length, far = new Array(n + 1).fill(0), lows = [], highs = [];
  let end = 0, a = 0, b = 0;   // a and b are the fronts of the two queues
  for (let start = 0; start < n; start++) {
    while (end < n) {
      const x = heights[end];
      const low = a < lows.length ? Math.min(x, heights[lows[a]]) : x;
      const high = b < highs.length ? Math.max(x, heights[highs[b]]) : x;
      if (high - low > spread) break;
      while (lows.length > a && heights[lows[lows.length - 1]] >= x) lows.pop();
      while (highs.length > b && heights[highs[highs.length - 1]] <= x) highs.pop();
      lows.push(end);
      highs.push(end);
      end++;
    }
    far[start] = end;
    if (lows[a] === start) a++;
    if (highs[b] === start) b++;
  }
  return far;
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.Arrays;

class Solution {
  static int fewestStages(int[] heights, int spread, int least) {
    int n = heights.length;
    int[] far = reach(heights, spread);                      //@ reach
    int[] need = new int[n + 1], later = new int[n + 2], queue = new int[n + 1];  //@ begin
    Arrays.fill(need, -1);                                   //@ begin
    for (int e = 0; e <= n + 1; e++) later[e] = e;           //@ begin
    need[0] = 0;                                             //@ begin
    int size = 1;                                            //@ begin
    for (int i = 0; i < size; i++) {
      int start = queue[i];                                  //@ take
      int e = open(later, Math.min(start + least, n + 1));   //@ take
      while (e <= far[start]) {                              //@ take
        need[e] = need[start] + 1;                           //@ claim
        later[e] = e + 1;                                    //@ claim
        queue[size++] = e;                                   //@ claim
        e = open(later, e);                                  //@ claim
      }
    }
    return need[n];                                          //@ end
  }

  static int open(int[] later, int e) {
    while (later[e] != e) {
      later[e] = later[later[e]];
      e = later[e];
    }
    return e;
  }

  // For each camp, the last camp at which a stage from there can end
  static int[] reach(int[] heights, int spread) {
    int n = heights.length, end = 0;
    int[] far = new int[n + 1];
    ArrayDeque<Integer> lows = new ArrayDeque<>(), highs = new ArrayDeque<>();
    for (int start = 0; start < n; start++) {
      while (end < n) {
        int x = heights[end];
        int low = lows.isEmpty() ? x : Math.min(x, heights[lows.peekFirst()]);
        int high = highs.isEmpty() ? x : Math.max(x, heights[highs.peekFirst()]);
        if (high - low > spread) break;
        while (!lows.isEmpty() && heights[lows.peekLast()] >= x) lows.pollLast();
        while (!highs.isEmpty() && heights[highs.peekLast()] <= x) highs.pollLast();
        lows.addLast(end);
        highs.addLast(end);
        end++;
      }
      far[start] = end;
      if (lows.peekFirst() == start) lows.pollFirst();
      if (highs.peekFirst() == start) highs.pollFirst();
    }
    return far;
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <numeric>
#include <vector>
using namespace std;

// For each camp, the last camp at which a stage from there can end
vector<int> reach(const vector<int>& heights, int spread) {
  int n = heights.size(), end = 0;
  vector<int> far(n + 1, 0);
  deque<int> lows, highs;
  for (int start = 0; start < n; start++) {
    while (end < n) {
      int x = heights[end];
      int low = lows.empty() ? x : min(x, heights[lows.front()]);
      int high = highs.empty() ? x : max(x, heights[highs.front()]);
      if (high - low > spread) break;
      while (!lows.empty() && heights[lows.back()] >= x) lows.pop_back();
      while (!highs.empty() && heights[highs.back()] <= x) highs.pop_back();
      lows.push_back(end);
      highs.push_back(end);
      end++;
    }
    far[start] = end;
    if (lows.front() == start) lows.pop_front();
    if (highs.front() == start) highs.pop_front();
  }
  return far;
}

int stillOpen(vector<int>& later, int e) {
  while (later[e] != e) {
    later[e] = later[later[e]];
    e = later[e];
  }
  return e;
}

int fewestStages(const vector<int>& heights, int spread, int least) {
  int n = heights.size();
  vector<int> far = reach(heights, spread);                  //@ reach
  vector<int> need(n + 1, -1), later(n + 2), queue = {0};    //@ begin
  iota(later.begin(), later.end(), 0);                       //@ begin
  need[0] = 0;                                               //@ begin
  for (size_t i = 0; i < queue.size(); i++) {
    int start = queue[i];                                    //@ take
    int e = stillOpen(later, min(start + least, n + 1));     //@ take
    while (e <= far[start]) {                                //@ take
      need[e] = need[start] + 1;                             //@ claim
      later[e] = e + 1;                                      //@ claim
      queue.push_back(e);                                    //@ claim
      e = stillOpen(later, e);                               //@ claim
    }
  }
  return need[n];                                            //@ end
}
`,
      },
    },
    {
      id: 'window-over-the-table',
      name: 'A window over heights and table',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each part enters two queues and leaves them once, each camp enters the third one and leaves it once. Nothing is ever walked over again.',
      idea: [
        'Fill the same table as in the first way, `best[end]` for every camp. The camps at which the last stage can begin form one stretch: from `left`, where all parts still fit, up to `end − least`.',
        '`left` comes from a window with two queues. One holds the parts that can still become the lowest, the other those that can still become the highest. While the two fronts are too far apart, `left` moves on.',
        'The smallest entry of the table in that stretch comes from a third queue. A new camp throws out all camps at the back that are not better: it stays allowed longer than they do. At the front stands the best camp that is still allowed.',
      ],
      right: [
        'A longer way never lets the last stage begin further left, because more parts can only be further apart. So both ends of the stretch move only to the right, and a camp that has dropped out is never needed again.',
        'A camp that was thrown out at the back came earlier and was no better than the new one. Whenever it would be allowed, the new one is allowed too. So the front of the queue is the smallest entry, and the table is the same as with the slow way.',
      ],
      use: 'The pattern behind many tables: each entry asks for the best of a stretch of earlier ones, and that stretch only moves forward.',
      views: { heights: { type: 'row', bars: true, label: 'height of each part' }, best: { type: 'row', label: 'best: fewest stages up to this camp' }, starts: { type: 'queue', label: 'camps to begin at, the best in front' } },
      *steps({ heights, spread, least }) {
        const n = heights.length, best = Array(n + 1).fill(-1), starts = []
        let left = 0
        best[0] = 0
        yield { at: 'begin', say: 'Camp 0 is the start and needs 0 stages. All queues are empty.', vars: { spread, least, left }, heights: { cells: heights }, best: { cells: drawn(best, 0), tone: { now: [0] } }, starts: { cells: [] } }
        for (let end = 1; end <= n; end++) {
          const x = heights[end - 1], old = left, seen = heights.slice(old, end), gap = Math.max(...seen) - Math.min(...seen)
          while (Math.max(...heights.slice(left, end)) - Math.min(...heights.slice(left, end)) > spread) left++
          const inside = heights.slice(left, end)
          const window = { vars: { end, left }, heights: { cells: heights, span: { window: [left, end - 1] }, tone: { now: [end - 1], pair: range(left, end - 1), bad: range(old, left), gone: range(0, old) } } }
          if (left > old) yield { at: ['enter', 'shrink'], say: `${x} comes in, and the window goes from ${Math.min(...seen)} to ${Math.max(...seen)}: ${gap} apart. A last stage can begin at camp ${left} at the earliest.`, ...window, best: { cells: drawn(best, end - 1), tone: { gone: range(0, left) } } }
          const start = end - least, says = [], at = left > old ? [] : ['enter']
          if (left === old) says.push(`${x} fits, from ${Math.min(...inside)} to ${Math.max(...inside)}.`)
          if (start < 0) says.push(`But ${partsOf(end)} ${end === 1 ? 'is' : 'are'} too few for a stage.`)
          else if (best[start] < 0) says.push(`Camp ${start} is far enough back now, but no way leads there.`)
          else {
            while (starts.length && best[starts.at(-1)] >= best[start]) starts.pop()
            starts.push(start)
            at.push('allow')
            says.push(`Camp ${start} is far enough back now and joins with ${best[start]}.`)
          }
          const out = starts.filter((s) => s < left)
          if (out.length) { while (starts.length && starts[0] < left) starts.shift(); at.push('drop'); says.push(`Camp ${out.join(', ')} is too far back and drops out.`) }
          if (starts.length) { best[end] = best[starts[0]] + 1; at.push('best'); says.push(`Begin at camp ${starts[0]}: ${stagesOf(best[end])}.`) } else if (start >= 0) says.push('No camp to begin at.')
          yield { at, say: says.join(' '), ...window, heights: { cells: heights, span: { window: [left, end - 1] }, tone: starts.length ? { good: range(starts[0], end), pair: range(left, starts[0]), gone: range(0, left) } : { now: [end - 1], pair: range(left, end - 1), gone: range(0, left) } }, best: { cells: drawn(best, end), tone: { pair: starts.slice(0, 1), [best[end] < 0 ? 'bad' : 'good']: [end], gone: range(0, left) } }, starts: { cells: [...starts], tone: { good: starts.length ? [0] : [] } } }
        }
        yield { at: 'end', say: best[n] < 0 ? 'The last camp can’t be reached, so return -1.' : `The table says ${best[n]} at the last camp. That is the answer.`, vars: {}, heights: { cells: heights }, best: { cells: drawn(best), tone: { good: [n] } }, starts: { cells: [...starts] } }
        return best[n]
      },
      code: {
        python: `
from collections import deque

def fewest_stages(heights, spread, least):
    n = len(heights)
    best, left = [0] + [-1] * n, 0                       #@ begin
    lows, highs, starts = deque(), deque(), deque()      #@ begin
    for end in range(1, n + 1):
        x = heights[end - 1]                             #@ enter
        while lows and heights[lows[-1]] >= x:           #@ enter
            lows.pop()
        while highs and heights[highs[-1]] <= x:         #@ enter
            highs.pop()
        lows.append(end - 1)                             #@ enter
        highs.append(end - 1)                            #@ enter
        while heights[highs[0]] - heights[lows[0]] > spread:
            left += 1                                    #@ shrink
            if lows[0] < left:                           #@ shrink
                lows.popleft()
            if highs[0] < left:                          #@ shrink
                highs.popleft()
        start = end - least
        if start >= 0 and best[start] >= 0:
            while starts and best[starts[-1]] >= best[start]:  #@ allow
                starts.pop()
            starts.append(start)                         #@ allow
        while starts and starts[0] < left:
            starts.popleft()                             #@ drop
        if starts:
            best[end] = best[starts[0]] + 1              #@ best
    return best[n]                                       #@ end
`,
        js: `
function fewestStages(heights, spread, least) {
  const n = heights.length, best = new Array(n + 1).fill(-1);  //@ begin
  const lows = [], highs = [], starts = [];                  //@ begin
  let a = 0, b = 0, c = 0, left = 0;  // a, b, c: fronts of the queues
  best[0] = 0;                                               //@ begin
  for (let end = 1; end <= n; end++) {
    const x = heights[end - 1];                              //@ enter
    while (lows.length > a && heights[lows[lows.length - 1]] >= x) lows.pop();   //@ enter
    while (highs.length > b && heights[highs[highs.length - 1]] <= x) highs.pop();  //@ enter
    lows.push(end - 1);                                      //@ enter
    highs.push(end - 1);                                     //@ enter
    while (heights[highs[b]] - heights[lows[a]] > spread) {
      left++;                                                //@ shrink
      if (lows[a] < left) a++;                               //@ shrink
      if (highs[b] < left) b++;                              //@ shrink
    }
    const start = end - least;
    if (start >= 0 && best[start] >= 0) {
      while (starts.length > c && best[starts[starts.length - 1]] >= best[start]) {  //@ allow
        starts.pop();
      }
      starts.push(start);                                    //@ allow
    }
    while (c < starts.length && starts[c] < left) c++;       //@ drop
    if (c < starts.length) best[end] = best[starts[c]] + 1;  //@ best
  }
  return best[n];                                            //@ end
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.Arrays;

class Solution {
  static int fewestStages(int[] heights, int spread, int least) {
    int n = heights.length, left = 0;                              //@ begin
    int[] best = new int[n + 1];                                   //@ begin
    Arrays.fill(best, -1);                                         //@ begin
    best[0] = 0;                                                   //@ begin
    ArrayDeque<Integer> lows = new ArrayDeque<>();                 //@ begin
    ArrayDeque<Integer> highs = new ArrayDeque<>(), starts = new ArrayDeque<>();  //@ begin
    for (int end = 1; end <= n; end++) {
      int x = heights[end - 1];                                    //@ enter
      while (!lows.isEmpty() && heights[lows.peekLast()] >= x) lows.pollLast();   //@ enter
      while (!highs.isEmpty() && heights[highs.peekLast()] <= x) highs.pollLast();  //@ enter
      lows.addLast(end - 1);                                       //@ enter
      highs.addLast(end - 1);                                      //@ enter
      while (heights[highs.peekFirst()] - heights[lows.peekFirst()] > spread) {
        left++;                                                    //@ shrink
        if (lows.peekFirst() < left) lows.pollFirst();             //@ shrink
        if (highs.peekFirst() < left) highs.pollFirst();           //@ shrink
      }
      int start = end - least;
      if (start >= 0 && best[start] >= 0) {
        while (!starts.isEmpty() && best[starts.peekLast()] >= best[start]) {  //@ allow
          starts.pollLast();
        }
        starts.addLast(start);                                     //@ allow
      }
      while (!starts.isEmpty() && starts.peekFirst() < left) starts.pollFirst();  //@ drop
      if (!starts.isEmpty()) best[end] = best[starts.peekFirst()] + 1;            //@ best
    }
    return best[n];                                                //@ end
  }
}
`,
        cpp: `
#include <deque>
#include <vector>
using namespace std;

int fewestStages(const vector<int>& heights, int spread, int least) {
  int n = heights.size(), left = 0;                          //@ begin
  vector<int> best(n + 1, -1);                               //@ begin
  best[0] = 0;                                               //@ begin
  deque<int> lows, highs, starts;                            //@ begin
  for (int end = 1; end <= n; end++) {
    int x = heights[end - 1];                                //@ enter
    while (!lows.empty() && heights[lows.back()] >= x) lows.pop_back();   //@ enter
    while (!highs.empty() && heights[highs.back()] <= x) highs.pop_back();  //@ enter
    lows.push_back(end - 1);                                 //@ enter
    highs.push_back(end - 1);                                //@ enter
    while (heights[highs.front()] - heights[lows.front()] > spread) {
      left++;                                                //@ shrink
      if (lows.front() < left) lows.pop_front();             //@ shrink
      if (highs.front() < left) highs.pop_front();           //@ shrink
    }
    int start = end - least;
    if (start >= 0 && best[start] >= 0) {
      while (!starts.empty() && best[starts.back()] >= best[start]) {  //@ allow
        starts.pop_back();
      }
      starts.push_back(start);                               //@ allow
    }
    while (!starts.empty() && starts.front() < left) starts.pop_front();  //@ drop
    if (!starts.empty()) best[end] = best[starts.front()] + 1;            //@ best
  }
  return best[n];                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Walks as far as possible each day',
      js: `
function fewestStages(heights, spread, least) {
  let stages = 0, start = 0;
  while (start < heights.length) {
    let low = heights[start], high = low, end = start;
    while (end < heights.length) {
      low = Math.min(low, heights[end]);
      high = Math.max(high, heights[end]);
      if (high - low > spread) break;
      end++;
    }
    if (end - start < least) return -1;
    stages++;
    start = end;
  }
  return stages;
}
`,
    },
    {
      name: 'Lets the last stage be too short',
      js: `
function fewestStages(heights, spread, least) {
  const n = heights.length, best = new Array(n + 1).fill(-1);
  const lows = [], highs = [], starts = [];
  let a = 0, b = 0, c = 0, left = 0;
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    const x = heights[end - 1];
    while (lows.length > a && heights[lows[lows.length - 1]] >= x) lows.pop();
    while (highs.length > b && heights[highs[highs.length - 1]] <= x) highs.pop();
    lows.push(end - 1);
    highs.push(end - 1);
    while (heights[highs[b]] - heights[lows[a]] > spread) {
      left++;
      if (lows[a] < left) a++;
      if (highs[b] < left) b++;
    }
    const start = end - least;
    if (start >= 0 && best[start] >= 0) {
      while (starts.length > c && best[starts[starts.length - 1]] >= best[start]) starts.pop();
      starts.push(start);
    }
    while (c < starts.length && starts[c] < left) c++;
    if (c < starts.length) best[end] = best[starts[c]] + 1;
  }
  if (best[n] >= 0) return best[n];
  let end = n;
  while (best[end] < 0) end--;
  return best[end] + 1;
}
`,
    },
    {
      name: 'Goes on from camps nobody can reach',
      js: `
function fewestStages(heights, spread, least) {
  const n = heights.length, best = new Array(n + 1).fill(-1);
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    let low = heights[end - 1], high = low;
    for (let start = end - 1; start >= 0; start--) {
      low = Math.min(low, heights[start]);
      high = Math.max(high, heights[start]);
      if (high - low > spread) break;
      if (end - start < least) continue;
      if (best[end] < 0 || best[start] + 1 < best[end]) best[end] = best[start] + 1;
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Compares neighbours only',
      js: `
function fewestStages(heights, spread, least) {
  let stages = 1, size = 1;
  for (let i = 1; i < heights.length; i++) {
    if (Math.abs(heights[i] - heights[i - 1]) > spread) {
      if (size < least) return -1;
      stages++;
      size = 0;
    }
    size++;
  }
  return size < least ? -1 : stages;
}
`,
    },
    {
      name: 'Drags the highest part along',
      js: `
function fewestStages(heights, spread, least) {
  const n = heights.length, best = new Array(n + 1).fill(-1);
  let left = 0, high = -Infinity;
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    high = Math.max(high, heights[end - 1]);
    let low = Infinity;
    for (let i = left; i < end; i++) low = Math.min(low, heights[i]);
    while (left < end - 1 && high - low > spread) {
      left++;
      low = Infinity;
      for (let i = left; i < end; i++) low = Math.min(low, heights[i]);
    }
    if (high - low > spread) continue;
    for (let start = left; start <= end - least; start++) {
      if (best[start] >= 0 && (best[end] < 0 || best[start] + 1 < best[end])) best[end] = best[start] + 1;
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Begins a stage too far back',
      js: `
function fewestStages(heights, spread, least) {
  const n = heights.length, best = new Array(n + 1).fill(-1);
  const lows = [], highs = [];
  let a = 0, b = 0, left = 0, smallest = Infinity;
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    const x = heights[end - 1];
    while (lows.length > a && heights[lows[lows.length - 1]] >= x) lows.pop();
    while (highs.length > b && heights[highs[highs.length - 1]] <= x) highs.pop();
    lows.push(end - 1);
    highs.push(end - 1);
    while (heights[highs[b]] - heights[lows[a]] > spread) {
      left++;
      if (lows[a] < left) a++;
      if (highs[b] < left) b++;
    }
    const start = end - least;
    if (start >= 0 && best[start] >= 0) smallest = Math.min(smallest, best[start]);
    if (start >= left && smallest < Infinity) best[end] = smallest + 1;
  }
  return best[n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Making every stage as long as possible', text: 'The longest first stage can leave a rest that is too short. In 5, 5, 5, 7, 9 a greedy club walks four parts and is stuck with the 9. A shorter first day helps, and only the table knows how much shorter.', wrong: 'Walks as far as possible each day', shows: { heights: [5, 5, 5, 7, 9], spread: 2, least: 2 } },
    { title: 'Counting with -1', text: 'The -1 in the table is a mark, not a number of stages. If it is not tested for, `-1 + 1` makes a camp look as if it needed no stage at all, and it is even the smallest entry.', wrong: 'Goes on from camps nobody can reach', shows: { heights: [1, 1, 8, 1, 1], spread: 1, least: 2 } },
    { title: 'Looking at neighbours instead of extremes', text: 'A way can climb by tiny steps and still end far above its beginning. What counts is the lowest and the highest part of the whole stage.', wrong: 'Compares neighbours only', shows: { heights: [1, 2, 3, 4, 5, 6], spread: 1, least: 2 } },
    { title: 'One smallest number instead of a queue', text: 'The smallest table entry so far can lie too far back for the next stage. Then the second smallest is needed, and a single variable has forgotten it. The queue keeps those that may still get their turn.', wrong: 'Begins a stage too far back', shows: { heights: [1, 5, 5, 5], spread: 2, least: 1 } },
  ],
  questions: [
    { q: 'Does walking as far as possible ever arrive, but with too many stages?', a: 'No. If it gets to the last camp, its camps lie at least as far along the way as those of any other plan, stage for stage. So it then needs the fewest. It only fails by getting stuck, and then it says nothing about the answer.' },
    { q: 'Why does the newer of two equally good camps win?', a: 'Both may be used from now on, but the older one drops out first, because the left end of the window moves to the right. So there is no case in which only the older one helps.' },
    { q: 'How do I get the camps themselves?', a: 'Write down for each camp at which one its last stage begins, the front of the queue at that moment. From the last camp follow these notes back to camp 0.' },
    { q: 'And if a stage must not be longer than a certain length either?', a: 'Then the last stage may not begin further left than `end` minus that length. Let `left` be at least that. It still moves only to the right, so nothing else changes.' },
  ],
  related: ['longest-stretch-with-bounded-spread', 'can-a-text-be-cut-into-words', 'largest-value-in-every-window', 'best-picks-at-most-k-apart'],
}
