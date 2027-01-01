const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const towers = (n) => (n === 1 ? 'one tower' : `${n} towers`)

export default {
  rank: 10014,
  title: 'Pairs of towers that see each other',
  also: ['number of visible pairs', 'visible people in a queue', 'pairs that can see each other', 'patrik'],
  level: 'hard',
  sections: ['arrays'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['stack', 'monotonic stack', 'counting'],
  topics: ['stacks', 'arrays'],
  about: 'Count the pairs in a long row of towers where no tower in between is tall enough to hide one from the other.',

  task: [
    'Old watchtowers stand along a coast in one straight row, and on the top of each one burns a light. Two towers see each other unless a tower between them is taller than one of the two. A tower of the same height hides nothing, and neighbours always see each other.',
    'You get the `heights` in the order of the row. Return how many pairs of towers see each other. Each pair counts once, no matter from which side you look.',
  ],
  call: {
    name: 'pairsInSight',
    takes: { heights: { type: 'int[]', label: 'Heights of the towers', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { heights: [6, 3, 3, 5, 2, 5] }, out: 10, why: 'Six towers make 15 pairs. The first 5 cuts off five of them: it hides the 2 from all three before it, and the last 5 from both towers of height 3.' },
    { in: { heights: [4, 4, 4] }, out: 3, why: 'The tower in the middle is not taller than the others, so the two at the ends see each other as well.' },
    { in: { heights: [2, 7, 3] }, out: 2, why: 'Only neighbours. The 7 stands between the other two and is taller than both.' },
  ],
  limits: [
    { is: '1 to 200,000 towers', so: 'There can be 20 billion pairs. So you can neither look at each of them, nor count them one by one, and the result needs 64 bits.' },
    { is: 'Heights between 1 and 1,000,000,000', so: 'Only which one is taller matters, so the unit can be anything. Many towers can have the same height.' },
  ],
  hints: [
    'Let the towers be built one after the other. Which ones does a new tower see, looking back? And which of those before will never be seen again by any tower that comes later?',
    'A tower that stands before a taller one is hidden from all that come after that. If you forget it, in what order are the heights of those you still remember?',
    'Towers of the same height do not hide each other, so they all stay. But from behind they are all seen or all passed together. What is enough to remember about them?',
  ],
  asks: {
    views: { heights: { type: 'row', bars: true, label: 'heights' } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, heights: { cells: heights, tone } })
      yield draw('Six towers in a row. How many pairs see each other?')
      yield draw('The 6 and the first 5 do: both towers between them are smaller.', { good: [0, 3], gone: [1, 2] })
      yield draw('The first 3 and the 5 do too. The other 3 is not taller, so it hides nothing.', { good: [1, 3], pair: [2] })
      yield draw('The 6 and the 2 do not. The 5 between them is taller than the 2.', { now: [0, 4], bad: [3] })
      yield draw('The 6 and the last 5 see each other, past a 5 of the same height.', { good: [0, 5], pair: [3], gone: [1, 2, 4] })
      yield draw('Counting all of them gives 10 pairs.', { good: range(0, 6) })
    },
  },
  hidden: [
    { name: 'A single tower', in: { heights: [5] }, breaks: 'Counting a tower as a pair with itself. A tower alone has no other one to see, so the answer is 0.' },
    { name: 'All of the same height', in: { heights: [7, 7, 7, 7] }, breaks: 'Taking the same height for a wall. Here each tower sees all the others, 6 pairs in all.', catches: ['Lets the same height hide a tower', 'Forgets the towers of the same height'] },
    { name: 'Two small ones between two tall ones', in: { heights: [9, 4, 4, 9] }, breaks: 'Throwing out a tower when the next one of the same height comes. The last 9 sees both small ones and the first 9.', catches: ['Forgets the towers of the same height'] },
    { name: 'Three tall ones in front', in: { heights: [8, 8, 8, 3, 1] }, breaks: 'Counting a whole group of tall ones for each tower that comes later. Only the last 8 is in sight of the 3, the two before it are hidden.', catches: ['Counts the whole group of taller ones'] },
    { name: 'The 5 in the middle', in: { heights: [3, 5, 3] }, breaks: 'Remembering how often a height came so far. The two 3 do not see each other, because a 5 came in between.', catches: ['Counts towers of the same height across a taller one'] },
    { name: 'Two hills', in: { heights: [1, 4, 2, 3, 2, 4, 1] }, breaks: 'Looking only for the next taller one. The two 4 see each other over the whole valley.', catches: ['Only looks for the next taller one', 'Counts the whole group of taller ones'] },
    { name: 'Lowest and largest heights', in: { heights: [1000000000, 1, 1000000000, 1, 999999999] }, breaks: 'A start value of a billion that means “no tower”. Here a tower really is that tall.' },
    { name: 'Largest size, all the same height', size: 200000, make: 'worst', want: ({ heights }) => heights.length * (heights.length - 1) / 2, breaks: 'Counting the pairs one by one, or in 32 bits. There are 19,999,900,000 of them.', catches: ['walk-from-each', 'everybody-on-the-stack', 'Counts in 32 bits'] },
    { name: 'Largest size, falling all the way', size: 200000, make: (r, n) => ({ heights: range(0, n).map((i) => 1000000000 - 5000 * i) }), want: ({ heights }) => heights.length - 1, breaks: 'Looking back through all towers that are taller. None is ever taken off the stack here, and only the neighbour is in sight.', catches: ['walk-from-each', 'Only looks for the next taller one'] },
    { name: 'Largest size, a flat valley', size: 200000, make: (r, n) => ({ heights: [...Array(n >> 2).fill(900), ...Array(2 * (n >> 2)).fill(400), ...Array(n >> 2).fill(900)] }), want: ({ heights }) => (heights.length / 2) * (heights.length / 2 + 1), breaks: 'Counting in 32 bits again, and losing the tall ones on the left. They see those on the right over 100,000 smaller towers.', catches: ['walk-from-each', 'everybody-on-the-stack', 'Counts in 32 bits', 'Forgets the towers of the same height'] },
    { name: 'Largest size, high and low in turn', size: 200000, make: (r, n) => ({ heights: range(0, n).map((i) => (i % 2 ? r.int(1, 1000) : 900000 + (i >> 1) % 80)) }), breaks: 'Every mistake with equal heights that come back after a taller one. The tall ones rise in 80 steps and begin again, over a thousand times.', catches: ['walk-from-each: python', 'Counts towers of the same height across a taller one', 'Counts the whole group of taller ones'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Anything that holds only for a neat order. Large and small groups of the same height come in every mixture.', catches: ['Only looks for the next taller one', 'Lets the same height hide a tower'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ heights: r.ints(n, 1, n > 8 ? 30000 : r.pick([2, 4, 9])) }),
  worst: (n) => ({ heights: Array(n).fill(7) }),

  approaches: [
    {
      id: 'walk-from-each',
      name: 'Look along the row from each tower',
      time: 'O(n²)', space: 'O(1)',
      cost: 'With equal heights no tower is ever hidden, and each walk goes to the end of the row. For 200,000 towers that is 20 billion steps.',
      idea: [
        'Every pair has a left tower and a right one. So look from each tower only to the right, then no pair is counted twice.',
        'On the way remember the tallest one you have passed. The next tower is in sight if this tallest one is not taller than the next tower. As soon as you pass a tower that is taller than the one you look from, the walk ends.',
      ],
      right: 'Two towers see each other if the tallest one between them is not taller than either of the two. While the walk goes on, no tower passed is taller than the one you look from, so only the other one has to be compared. Once a taller one is passed, it stands between for all that follow.',
      use: 'To check a faster answer on short rows.',
      views: { heights: { type: 'row', bars: true, label: 'heights' } },
      *steps({ heights }) {
        const n = heights.length
        let pairs = 0
        yield { at: 'begin', say: 'Each tower looks to the right only, so each pair is counted once.', vars: { pairs }, heights: { cells: heights } }
        for (let i = 0; i < n; i++) {
          const seen = [], hidden = []
          let tallest = 0, j = i + 1
          for (; j < n && tallest <= heights[i]; j++) {
            if (heights[j] >= tallest) { seen.push(j); tallest = heights[j] } else hidden.push(j)
          }
          pairs += seen.length
          const stop = j < n || tallest > heights[i]
          yield { at: ['look', ...(j > i + 1 ? ['tallest'] : []), ...(seen.length ? ['seen'] : [])], say: i === n - 1 ? `No tower stands to the right of the last ${heights[i]}.` : `The ${heights[i]} sees ${towers(seen.length)}${hidden.length ? `, ${hidden.length === 1 ? 'one is' : `${hidden.length} are`} hidden` : ''}. ${stop ? `The look ends behind the ${heights[j - 1]}, which is taller.` : 'The look goes to the end.'}`, vars: { i, pairs }, heights: { cells: heights, at: { i }, tone: { now: [i], good: seen, bad: hidden, gone: range(j, n) } } }
        }
        yield { at: 'end', say: `All looks together found ${pairs} ${pairs === 1 ? 'pair' : 'pairs'}.`, vars: { pairs }, heights: { cells: heights } }
        return pairs
      },
      code: {
        python: `
def pairs_in_sight(heights):
    n, pairs = len(heights), 0                  #@ begin
    for i in range(n):
        tallest = 0                             #@ look
        for j in range(i + 1, n):               #@ look
            if heights[j] >= tallest:           #@ tallest
                pairs += 1                      #@ seen
                tallest = heights[j]            #@ seen
            if tallest > heights[i]:            #@ tallest
                break
    return pairs                                #@ end
`,
        js: `
function pairsInSight(heights) {
  const n = heights.length;
  let pairs = 0;                                //@ begin
  for (let i = 0; i < n; i++) {
    let tallest = 0;                            //@ look
    for (let j = i + 1; j < n; j++) {           //@ look
      if (heights[j] >= tallest) {              //@ tallest
        pairs++;                                //@ seen
        tallest = heights[j];                   //@ seen
      }
      if (tallest > heights[i]) break;          //@ tallest
    }
  }
  return pairs;                                 //@ end
}
`,
        java: `
class Solution {
  static long pairsInSight(int[] heights) {
    int n = heights.length;
    long pairs = 0;                             //@ begin
    for (int i = 0; i < n; i++) {
      int tallest = 0;                          //@ look
      for (int j = i + 1; j < n; j++) {         //@ look
        if (heights[j] >= tallest) {            //@ tallest
          pairs++;                              //@ seen
          tallest = heights[j];                 //@ seen
        }
        if (tallest > heights[i]) break;        //@ tallest
      }
    }
    return pairs;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long pairsInSight(const vector<int>& heights) {
  int n = heights.size();
  long long pairs = 0;                          //@ begin
  for (int i = 0; i < n; i++) {
    int tallest = 0;                            //@ look
    for (int j = i + 1; j < n; j++) {           //@ look
      if (heights[j] >= tallest) {              //@ tallest
        pairs++;                                //@ seen
        tallest = heights[j];                   //@ seen
      }
      if (tallest > heights[i]) break;          //@ tallest
    }
  }
  return pairs;                                 //@ end
}
`,
      },
    },
    {
      id: 'everybody-on-the-stack',
      name: 'Keep all towers that are still in sight',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each tower leaves the stack once at most, which is cheap. But towers of the same height stay, and each new one counts through all of them: again 20 billion steps when all are equally tall.',
      idea: [
        'Let the towers come one by one and keep a stack of those that a later one could still see. A new tower sends all smaller ones off the stack: from now on it stands in front of them.',
        'So the heights on the stack never rise from bottom to top. The new tower looks back from the top: all smaller ones are in sight and leave. Those of the same height are in sight and stay. The first taller one is in sight too, and hides all others below.',
      ],
      right: 'A tower that was taken off stood before a taller one. That one also stands between it and all that come later, so no pair is lost. A tower that is still on the stack has no taller one behind it. So the new tower sees those on top, until the first taller one blocks the view.',
      use: 'When all heights are different. Then no equal ones have to be counted through, and the time is O(n).',
      views: { heights: { type: 'row', bars: true, label: 'heights' }, waiting: { type: 'stack', label: 'still in sight for later ones' } },
      *steps({ heights }) {
        const stack = []
        let pairs = 0
        const show = (i, tone = {}, stackTone = {}) => ({ heights: { cells: heights, at: i < heights.length ? { i } : {}, tone }, waiting: { cells: stack.map((k) => heights[k]), tone: stackTone } })
        yield { at: 'begin', say: 'The row is empty. The stack will hold all towers that a later one could see.', vars: { pairs }, ...show(heights.length) }
        for (const [i, h] of heights.entries()) {
          const smaller = [], equal = []
          while (stack.length && heights[stack.at(-1)] < h) smaller.push(stack.pop())
          let k = stack.length
          while (k && heights[stack[k - 1]] === h) equal.push(stack[--k])
          const taller = k ? [stack[k - 1]] : [], found = smaller.length + equal.length + taller.length
          pairs += found
          const parts = [smaller.length && `${smaller.length === 1 ? 'one' : smaller.length} smaller, which ${smaller.length === 1 ? 'leaves' : 'leave'}`, equal.length && `${equal.length === 1 ? 'one' : equal.length} of the same height`, taller.length && `the ${heights[taller[0]]} as the next taller one`].filter(Boolean)
          stack.push(i)
          yield { at: ['new', ...(smaller.length ? ['smaller'] : []), ...(equal.length ? ['equal'] : []), ...(taller.length ? ['taller'] : []), 'join'], say: found ? `The ${h} sees ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')}${parts.length > 2 || smaller.length ? ',' : ''} and ${parts.at(-1)}` : parts[0]}.` : `The ${h} is the first and sees no other one.`, vars: { i, pairs }, ...show(i, { now: [i], good: [...smaller, ...equal, ...taller] }, { now: [stack.length - 1] }) }
        }
        yield { at: 'end', say: `The row is complete, with ${pairs} ${pairs === 1 ? 'pair' : 'pairs'}.`, vars: { pairs }, ...show(heights.length) }
        return pairs
      },
      code: {
        python: `
def pairs_in_sight(heights):
    pairs, in_sight = 0, []                       #@ begin
    for h in heights:                             #@ new
        while in_sight and in_sight[-1] < h:      #@ smaller
            in_sight.pop()                        #@ smaller
            pairs += 1                            #@ smaller
        k = len(in_sight)
        while k > 0 and in_sight[k - 1] == h:     #@ equal
            k -= 1                                #@ equal
            pairs += 1                            #@ equal
        if k > 0:
            pairs += 1                            #@ taller
        in_sight.append(h)                        #@ join
    return pairs                                  #@ end
`,
        js: `
function pairsInSight(heights) {
  const inSight = [];
  let pairs = 0;                                  //@ begin
  for (const h of heights) {                      //@ new
    while (inSight.length && inSight.at(-1) < h) {   //@ smaller
      inSight.pop();                              //@ smaller
      pairs++;                                    //@ smaller
    }
    let k = inSight.length;
    while (k > 0 && inSight[k - 1] === h) {       //@ equal
      k--;                                        //@ equal
      pairs++;                                    //@ equal
    }
    if (k > 0) {
      pairs++;                                    //@ taller
    }
    inSight.push(h);                              //@ join
  }
  return pairs;                                   //@ end
}
`,
        java: `
class Solution {
  static long pairsInSight(int[] heights) {
    int[] inSight = new int[heights.length];
    int size = 0;                                 //@ begin
    long pairs = 0;                               //@ begin
    for (int h : heights) {                       //@ new
      while (size > 0 && inSight[size - 1] < h) { //@ smaller
        size--;                                   //@ smaller
        pairs++;                                  //@ smaller
      }
      int k = size;
      while (k > 0 && inSight[k - 1] == h) {      //@ equal
        k--;                                      //@ equal
        pairs++;                                  //@ equal
      }
      if (k > 0) {
        pairs++;                                  //@ taller
      }
      inSight[size++] = h;                        //@ join
    }
    return pairs;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long pairsInSight(const vector<int>& heights) {
  vector<int> inSight;                            //@ begin
  long long pairs = 0;                            //@ begin
  for (int h : heights) {                         //@ new
    while (!inSight.empty() && inSight.back() < h) {   //@ smaller
      inSight.pop_back();                         //@ smaller
      pairs++;                                    //@ smaller
    }
    int k = inSight.size();
    while (k > 0 && inSight[k - 1] == h) {        //@ equal
      k--;                                        //@ equal
      pairs++;                                    //@ equal
    }
    if (k > 0) {
      pairs++;                                    //@ taller
    }
    inSight.push_back(h);                         //@ join
  }
  return pairs;                                   //@ end
}
`,
      },
    },
    {
      id: 'groups-of-equal-height',
      name: 'Keep groups of the same height',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each tower adds at most one group and each group leaves once. A group of any size is counted in a single step.',
      idea: [
        'Towers of the same height on the stack lie directly above each other, and they are always treated alike. So put one entry there for the whole group: the height and how many there are.',
        'A new tower takes off every group that is smaller and adds its number to the result. If the group on top now has the same height, its number is added as well, and the group grows by one. Below that at most one more is in sight: the last tower of the next taller group.',
      ],
      right: 'The heights on the stack now really fall from bottom to top, for equal ones share an entry. All towers in a smaller group or in the same group are in sight, since none behind them is taller. Of the next taller group only the last tower is in sight. The others of that group stand behind this one, and it is taller than the new tower.',
      use: 'The way to go for long rows. Groups with a count help in many tasks with such a stack, wherever equal values make trouble.',
      views: { heights: { type: 'row', bars: true, label: 'heights' }, groups: { type: 'stack', label: 'groups still in sight: height × number' } },
      *steps({ heights }) {
        const groups = []
        let pairs = 0
        const show = (i, tone = {}, groupTone = {}) => ({ heights: { cells: heights, at: i < heights.length ? { i } : {}, tone }, groups: { cells: groups.map((g) => `${g.h}×${g.who.length}`), tone: groupTone } })
        yield { at: 'begin', say: 'No group yet. Each one will be a height with the number of towers that have it.', vars: { pairs }, ...show(heights.length) }
        for (const [i, h] of heights.entries()) {
          while (groups.length && groups.at(-1).h < h) {
            const g = groups.pop()
            pairs += g.who.length
            yield { at: 'smaller', say: `The ${h} sees ${g.who.length === 1 ? `the ${g.h}` : `${g.who.length === 2 ? 'both' : `all ${g.who.length}`} of height ${g.h}`} and hides ${g.who.length === 1 ? 'it' : 'them'} from now on. This group leaves the stack.`, vars: { i, pairs }, ...show(i, { now: [i], good: g.who }) }
          }
          const same = groups.at(-1)?.h === h ? groups.pop() : null, next = groups.at(-1)
          const seen = [...(same ? same.who : []), ...(next ? [next.who.at(-1)] : [])]
          pairs += seen.length
          groups.push({ h, who: [...(same ? same.who : []), i] })
          const more = next ? `${next.who.length > 1 ? `the last ${next.h}` : `the ${next.h}`}, the next taller one` : ''
          yield { at: [...(same ? ['same'] : []), ...(next ? ['taller'] : []), 'join'], say: same ? `The ${h} sees ${same.who.length === 1 ? `the other ${h}` : `all ${same.who.length} others of height ${h}`}${next ? `, and ${more}` : ''}. This group has ${same.who.length + 1} towers now.` : next ? `The ${h} sees ${more}, and begins a group of its own.` : i ? `No taller one is left. The ${h} begins a group of its own.` : `The ${h} is the first and begins a group.`, vars: { i, pairs }, ...show(i, { now: [i], good: seen }, { now: [groups.length - 1] }) }
        }
        yield { at: 'end', say: `Each tower has looked back once. Together that makes ${pairs} ${pairs === 1 ? 'pair' : 'pairs'}.`, vars: { pairs }, ...show(heights.length) }
        return pairs
      },
      code: {
        python: `
def pairs_in_sight(heights):
    pairs, groups = 0, []                         #@ begin
    for h in heights:
        while groups and groups[-1][0] < h:       #@ smaller
            pairs += groups.pop()[1]              #@ smaller
        same = 0
        if groups and groups[-1][0] == h:
            same = groups.pop()[1]                #@ same
            pairs += same                         #@ same
        if groups:
            pairs += 1                            #@ taller
        groups.append((h, same + 1))              #@ join
    return pairs                                  #@ end
`,
        js: `
function pairsInSight(heights) {
  const groups = [];
  let pairs = 0;                                  //@ begin
  for (const h of heights) {
    while (groups.length && groups.at(-1)[0] < h) {   //@ smaller
      pairs += groups.pop()[1];                   //@ smaller
    }
    let same = 0;
    if (groups.length && groups.at(-1)[0] === h) {
      same = groups.pop()[1];                     //@ same
      pairs += same;                              //@ same
    }
    if (groups.length) {
      pairs++;                                    //@ taller
    }
    groups.push([h, same + 1]);                   //@ join
  }
  return pairs;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long pairsInSight(int[] heights) {
    Deque<int[]> groups = new ArrayDeque<>();     //@ begin
    long pairs = 0;                               //@ begin
    for (int h : heights) {
      while (!groups.isEmpty() && groups.peek()[0] < h) {   //@ smaller
        pairs += groups.pop()[1];                 //@ smaller
      }
      int same = 0;
      if (!groups.isEmpty() && groups.peek()[0] == h) {
        same = groups.pop()[1];                   //@ same
        pairs += same;                            //@ same
      }
      if (!groups.isEmpty()) {
        pairs++;                                  //@ taller
      }
      groups.push(new int[] {h, same + 1});       //@ join
    }
    return pairs;                                 //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

long long pairsInSight(const vector<int>& heights) {
  vector<pair<int, int>> groups;                  //@ begin
  long long pairs = 0;                            //@ begin
  for (int h : heights) {
    while (!groups.empty() && groups.back().first < h) {   //@ smaller
      pairs += groups.back().second;              //@ smaller
      groups.pop_back();                          //@ smaller
    }
    int same = 0;
    if (!groups.empty() && groups.back().first == h) {
      same = groups.back().second;                //@ same
      pairs += same;                              //@ same
      groups.pop_back();                          //@ same
    }
    if (!groups.empty()) {
      pairs++;                                    //@ taller
    }
    groups.push_back({h, same + 1});              //@ join
  }
  return pairs;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets the towers of the same height',
      js: `
function pairsInSight(heights) {
  const stack = [];
  let pairs = 0;
  for (const h of heights) {
    while (stack.length && stack.at(-1) <= h) {
      stack.pop();
      pairs++;
    }
    if (stack.length) pairs++;
    stack.push(h);
  }
  return pairs;
}
`,
    },
    {
      name: 'Counts the whole group of taller ones',
      js: `
function pairsInSight(heights) {
  const groups = [];
  let pairs = 0;
  for (const h of heights) {
    while (groups.length && groups.at(-1)[0] < h) pairs += groups.pop()[1];
    const same = groups.length && groups.at(-1)[0] === h ? groups.pop()[1] : 0;
    pairs += same;
    if (groups.length) pairs += groups.at(-1)[1];
    groups.push([h, same + 1]);
  }
  return pairs;
}
`,
    },
    {
      name: 'Lets the same height hide a tower',
      js: `
function pairsInSight(heights) {
  const stack = [];
  let pairs = 0;
  for (const h of heights) {
    while (stack.length && stack.at(-1) < h) {
      stack.pop();
      pairs++;
    }
    if (stack.length) pairs++;
    if (stack.at(-1) === h) stack.pop();
    stack.push(h);
  }
  return pairs;
}
`,
    },
    {
      name: 'Counts towers of the same height across a taller one',
      js: `
function pairsInSight(heights) {
  const stack = [], often = new Map();
  let pairs = 0;
  for (const h of heights) {
    while (stack.length && stack.at(-1) < h) pairs += often.get(stack.pop());
    if (stack.at(-1) === h) stack.pop();
    pairs += often.get(h) || 0;
    if (stack.length) pairs++;
    often.set(h, (often.get(h) || 0) + 1);
    stack.push(h);
  }
  return pairs;
}
`,
    },
    {
      name: 'Only looks for the next taller one',
      js: `
function pairsInSight(heights) {
  const stack = [];
  let pairs = 0;
  for (const h of heights) {
    while (stack.length && stack.at(-1) < h) {
      stack.pop();
      pairs++;
    }
    stack.push(h);
  }
  return pairs;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      why: 'It only goes wrong above 2,147,483,647 pairs, which takes 65,537 towers of the same height or more.',
      js: `
function pairsInSight(heights) {
  const groups = [];
  let pairs = 0;
  for (const h of heights) {
    while (groups.length && groups.at(-1)[0] < h) pairs = (pairs + groups.pop()[1]) | 0;
    const same = groups.length && groups.at(-1)[0] === h ? groups.pop()[1] : 0;
    pairs = (pairs + same + (groups.length ? 1 : 0)) | 0;
    groups.push([h, same + 1]);
  }
  return pairs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking off towers of the same height', text: 'With `<=` in the loop an equal tower leaves the stack, although a later one could still see both. Equal heights have to stay, as a group with a number.', wrong: 'Forgets the towers of the same height', shows: { heights: [4, 4, 6] } },
    { title: 'Seeing a whole group of taller ones', text: 'Smaller groups and the group of the same height count in full. The next taller group counts as one: its last tower hides all the others of the group.', wrong: 'Counts the whole group of taller ones', shows: { heights: [5, 5, 2] } },
    { title: 'Counting only one direction', text: 'If each tower only looks for the next taller one, the pairs are missing in which the right tower is smaller, or equally tall.', wrong: 'Only looks for the next taller one', shows: { heights: [6, 2, 2] } },
    { title: 'Keeping one count for each height', text: 'How often a height came so far says too much. When a taller one comes, the count for all smaller heights has to begin again. On the stack this happens by itself, because the group leaves.', wrong: 'Counts towers of the same height across a taller one', shows: { heights: [1, 2, 1] } },
    { title: 'Counting in 32 bits', text: '200,000 towers of the same height make 19,999,900,000 pairs. An `int` ends at about 2.1 billion. In Java and C++ the sum has to be a `long` or `long long`.' },
  ],
  questions: [
    { q: 'How many pairs are there if all heights are different?', a: 'Fewer than 2n. Each pair has a smaller tower, and for this one the other is the first taller one on that side. Each tower has at most one such partner on the left and one on the right.' },
    { q: 'Could I keep every single tower on the stack and search in it?', a: 'Yes. The heights on the stack never rise, so a binary search finds where the equal ones begin, and their number is a difference of two places. That takes O(n log n) and needs no groups.' },
    { q: 'How do I count how many others each tower sees?', a: 'Go through the row twice, once from each side, and note for each tower how many it sees while looking back. The sum of both numbers is the answer for this tower. The sum over all towers counts every pair twice.' },
    { q: 'What changes if the same height blocks the view too?', a: 'Then a tower of the same height is the last one you see in that direction, and replaces the one on the stack. No groups are needed, and there are again fewer than 2n pairs.' },
  ],
  related: ['next-larger-value-to-the-right', 'largest-rectangle-under-a-skyline', 'numbers-larger-than-all-to-the-right', 'take-away-the-next-value-that-is-not-larger'],
}
