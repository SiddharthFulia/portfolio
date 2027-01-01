const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const add = (list) => list.reduce((sum, x) => sum + x, 0)
const places = (n) => (n === 1 ? '1 place' : `${n} places`)
// Twice the sum up to each stall. The last one is twice the total, and behind it there is no cut.
const twice = (stalls) => { let sum = 0; return stalls.map((x) => 2 * (sum += x)) }
const swap = (stalls, i, x) => stalls.map((y, k) => (k === i ? x : y))
const fits = (bars, goal, from = 0, to = bars.length - 1) => range(from, to).filter((j) => bars[j] === goal)
// A line at the height a bar needs, drawn over the bars it holds for. A height outside the picture has no line.
const line = (bars, a, b, look, goal) => (b < a ? null : goal >= 0 && goal <= Math.max(...bars) ? [a, b, look, [goal, goal]] : [a, b, look])
const frames = (list) => Object.fromEntries(Object.entries(list).filter(([, x]) => x))
const moves = (d) => `the total ${d > 0 ? 'rises' : 'falls'} by ${Math.abs(d)}`

export default {
  rank: 1010,
  title: 'Most balanced cuts after changing one value',
  also: ['maximum number of ways to partition an array', 'pivot index after one change', 'split into two parts with equal sums, one replacement'],
  level: 'hard',
  sections: ['hashing'],
  parts: { arrays: 'prefix-sums', hashing: 'frequency-counting' },
  tags: ['prefix sums', 'hash map', 'counting'],
  topics: ['arrays', 'hash-tables'],
  about: 'One stall of a market row may be replaced. In how many places can a rope then part the row into two equal halves?',

  task: [
    'Two sisters take over a row of market stalls. The list `stalls` says what each stall earns in a year, from left to right. A number below 0 is a loss.',
    'They want to stretch a rope between two neighbouring stalls, so that the stalls to the left of it earn as much together as the stalls to the right. Each sister needs at least one stall.',
    'Before that they may close one stall, whichever they like, and let a new one that earns `newcomer` stand in its place. They can also leave everything as it is.',
    'Return the largest number of places where the rope can be balanced in the end. If no change helps, the answer can be 0.',
  ],
  call: {
    name: 'mostBalancedCuts',
    takes: {
      stalls: { type: 'int[]', label: 'What each stall earns', min: -1000000, max: 1000000, least: 2, upTo: 200000, most: 8 },
      newcomer: { type: 'int', label: 'What the new stall earns', min: -1000000, max: 1000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { stalls: [2, 1, -2, 3, -3, 3, 2], newcomer: 1 }, out: 3, why: 'Replace the first 3. The row 2, 1, −2, 1, −3, 3, 2 earns 4, and the rope has 2 on both sides behind the first, the fourth and the sixth stall. Without a change there is only one place, behind the second stall.' },
    { in: { stalls: [4, 0, 0, 4], newcomer: 1 }, out: 3, why: 'As the row stands, the rope can go anywhere: there is always a 4 on each side. A new stall would spoil all three places.' },
    { in: { stalls: [5, 2], newcomer: 3 }, out: 0, why: 'There is one place for the rope. 5 and 2, 3 and 2, 5 and 3: none of the three rows is balanced there.' },
  ],
  limits: [
    { is: '2 to 200,000 stalls', so: 'Trying each stall and counting all places again takes 40 billion steps.' },
    { is: '-1,000,000 to 1,000,000 for a stall', so: 'The total can reach 200,000,000,000, which needs 64 bits. Losses make sums fall again, so the same sum can come up many times.' },
  ],
  hints: [
    'First without a change: write down the sum to the left of each place for the rope. What do you have to compare it with?',
    'Now one stall earns d more than before. What happens to the sums of the places in front of it, and what to those behind it? And what to the total?',
    'In front of the stall the old sum has to be half of the total plus d, behind it half of the total minus d. So you need to know how often a sum comes up in front of the stall, and how often behind it.',
  ],
  asks: {
    views: { stalls: { type: 'row', index: false, label: 'what each stall earns' } },
    *steps({ stalls, newcomer }) {
      const after = swap(stalls, 3, newcomer)
      const draw = (say, cells, cut, tone = {}) => ({ say, stalls: { cells, tone, span: cut ? { left: [0, cut - 1, 'pair'], right: [cut, cells.length - 1, 'kept'] } : {} } })
      yield draw('Seven stalls, two of them with a loss. Together they earn 6.', stalls)
      yield draw('Behind the second stall the rope is balanced: 2 + 1 = 3 on the left, and 3 on the right.', stalls, 2)
      yield draw('Behind the first stall it is not. There it parts 2 from 4.', stalls, 1)
      yield draw('One stall may make room for a new one that earns 1. Here it takes the place of the first 3.', after, 0, { now: [3] })
      yield draw('The row earns 4 now, and the rope is balanced behind the first stall: 2 and 2.', after, 1, { now: [3] })
      yield draw('It is balanced in two more places, here behind the fourth stall.', after, 4, { now: [3] })
      yield draw('And this is the third one. No other change gives more than 3 places, so return 3.', after, 6, { now: [3] })
    },
  },
  hidden: [
    { name: 'Two stalls, the first one goes', in: { stalls: [3, 4], newcomer: 4 }, breaks: 'Looking only at the places in front of the changed stall. The one place there is lies behind it here.' },
    { name: 'Two stalls, the second one goes', in: { stalls: [5, 2], newcomer: 5 }, breaks: 'Counting every place as if it lay behind the changed stall. Here the only one lies in front of it.', catches: ['Takes every cut for one behind the stall'] },
    { name: 'The rope right behind the new stall', in: { stalls: [1, 4, 2], newcomer: 6 }, breaks: 'Counting the place right behind the new stall among those in front. Its left side has the new value in it.', catches: ['Counts the cut right behind the stall as one in front'] },
    { name: 'Nothing should change', in: { stalls: [2, -2, 5, -5], newcomer: 4 }, breaks: 'Replacing a stall in any case. The row as it stands has one balanced place, and every change loses it.', catches: ['Replaces a stall in any case'] },
    { name: 'The total is odd', in: { stalls: [1, 2, 4], newcomer: 0 }, breaks: 'Rounding half of an odd total down. 7 cannot be parted into two equal sums, whatever lies behind the comma.', catches: ['Rounds half of an odd total down'] },
    { name: 'Odd and below 0', in: { stalls: [-2, -1, -2], newcomer: 4 }, breaks: 'Rounding half of −5 to −3 or to −2. Both come up as sums in this row, and neither parts it evenly.', catches: ['Rounds half of an odd total down'] },
    { name: 'The row earns nothing', in: { stalls: [3, 1, -4], newcomer: 9 }, breaks: 'Counting a place behind the last stall. With a total of 0 it looks balanced, but one sister would have no stall.', catches: ['Counts a cut behind the last stall'] },
    { name: 'One stall in the way', in: { stalls: [0, 0, 7, 0, 0], newcomer: 0 }, breaks: 'Only counting the places of the row as it stands. There are none, and with one change all four are balanced.', catches: ['Only counts, without a change'] },
    { name: 'Losses only', in: { stalls: [-3, -1, -2, -2], newcomer: -6 }, breaks: 'Believing that a balanced sum is above 0. Here both sisters have a loss of 6 in the end.' },
    { name: 'Largest size, equal losses', size: 200000, make: (r, n) => ({ stalls: Array(n).fill(-524288), newcomer: -524288 }), want: ({ stalls: { length: n } }) => (n % 2 ? 0 : 1), breaks: 'Sums in 32 bits. 524,288 is a power of 2, so places far from the middle look balanced too once the sums overflow.', catches: ['every-stall', 'Adds up in 32 bits'] },
    { name: 'Largest size, equal stalls', size: 200000, make: (r, n) => ({ stalls: Array(n).fill(524288), newcomer: 1000000 }), want: ({ stalls: { length: n } }) => (n % 2 ? 0 : 1), breaks: 'Sums in 32 bits, and counting all places again for each stall. Only the middle is balanced, and no change helps.', catches: ['every-stall', 'Adds up in 32 bits'] },
    { name: 'Largest size, a row of zeros', size: 200000, make: (r, n) => ({ stalls: Array(n).fill(0), newcomer: -1000000 }), want: ({ stalls: { length: n } }) => n - 1, breaks: 'Replacing a stall in any case. All places are balanced from the start, and the newcomer ruins them.', catches: ['every-stall', 'Replaces a stall in any case', 'Counts a cut behind the last stall'] },
    { name: 'Largest size, one stall spoils it all', size: 200000, make: (r, n) => ({ stalls: range(0, n).map((i) => (i === 0 || i === n - 1 ? -1000000 : i === n >> 1 ? 999999 : 0)), newcomer: 0 }), want: ({ stalls: { length: n } }) => n - 1, breaks: 'Not finding the one change that counts. The places in front of it and those behind it have to be added.', catches: ['every-stall', 'Takes every cut for one behind the stall', 'Only counts, without a change'] },
    { name: 'Largest size, small ups and downs', size: 200000, make: (r, n) => ({ stalls: r.ints(n, -2, 2), newcomer: r.int(-2, 2) }), breaks: 'Counting all places again for each stall. The same sums come up hundreds of times here.', catches: ['every-stall', 'Takes every cut for one behind the stall'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Too much work for each stall. Nearly every sum is new here, so the maps grow to 200,000 entries.', catches: ['every-stall'] },
  ],
  random: (r, n = r.int(2, 8)) => (n > 8 ? { stalls: r.ints(n, -1000000, 1000000), newcomer: r.int(-1000000, 1000000) } : { stalls: r.ints(n, -2, 3), newcomer: r.int(-2, 3) }),
  worst: (n) => ({ stalls: range(0, n).map((i) => (i % 3) - 1), newcomer: 1 }),

  approaches: [
    {
      id: 'every-stall',
      name: 'Replace each stall and count again',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n stalls to replace, and each time the rope goes through all n − 1 places. For 200,000 stalls that is 40 billion places.',
      idea: [
        'Begin with the row as it stands: walk from left to right, keep the sum on the left, and count the places where twice this sum is the total.',
        'Then do the same for each stall with the newcomer in its place. Keep the largest count.',
      ],
      right: 'Every row the sisters can have is tried, the unchanged one included. In each of them every place between two stalls is looked at once, and “both sides earn the same” is the same as “twice the left side is the total”.',
      use: 'To check the faster ways. Up to a few thousand stalls nothing else is needed.',
      views: { stalls: { type: 'row', index: false, label: 'the row that is tried' }, sums: { type: 'row', bars: true, index: false, label: 'twice the sum up to each stall' } },
      *steps({ stalls, newcomer }) {
        const n = stalls.length
        const look = (row) => { const bars = twice(row), goal = bars[n - 1] / 2, good = fits(bars, goal); return { count: good.length, goal, sums: { cells: bars, span: frames({ total: line(bars, 0, n - 2, 'pair', goal) }), tone: { good, gone: [n - 1] } } } }
        const first = look(stalls)
        let best = first.count
        yield { at: 'none', say: `The row earns ${t(first.goal)}. A place is balanced when twice the sum in front of it is ${t(first.goal)} too: ${places(first.count)}.`, vars: { best }, stalls: { cells: stalls }, sums: first.sums }
        for (let i = 0; i < n; i++) {
          const row = swap(stalls, i, newcomer), { count, goal, sums } = look(row), more = count > best
          if (more) best = count
          yield { at: ['try', ...(more ? ['best'] : [])], say: `${newcomer === stalls[i] ? `Stall ${i + 1} earns ${t(newcomer)} already.` : `Stall ${i + 1} earns ${t(newcomer)} instead of ${t(stalls[i])}.`} The total is ${t(goal)}, and ${count ? `${places(count)} ${count === 1 ? 'fits' : 'fit'}` : 'no place fits'}.${more ? ' That is the most so far.' : ''}`, vars: { best, count }, stalls: { cells: row, tone: { now: [i] } }, sums }
        }
        yield { at: 'end', say: `Every stall has been replaced once. The best row has ${places(best)}.`, vars: { best }, stalls: { cells: stalls }, sums: first.sums }
        return best
      },
      code: {
        python: `
def most_balanced_cuts(stalls, newcomer):
    row = list(stalls)
    best = count(row)                      #@ none
    for i in range(len(row)):
        row[i] = newcomer                  #@ try
        found = count(row)                 #@ try
        if found > best:                   #@ try
            best = found                   #@ best
        row[i] = stalls[i]                 #@ try
    return best                            #@ end

def count(row):
    total, left, found = sum(row), 0, 0    #@ none try
    for i in range(len(row) - 1):          #@ none try
        left += row[i]                     #@ none try
        if 2 * left == total:              #@ none try
            found += 1
    return found                           #@ none try
`,
        js: `
function mostBalancedCuts(stalls, newcomer) {
  const row = [...stalls];
  let best = count(row);                     //@ none
  for (let i = 0; i < row.length; i++) {
    row[i] = newcomer;                       //@ try
    const found = count(row);                //@ try
    if (found > best) best = found;          //@ try best
    row[i] = stalls[i];                      //@ try
  }
  return best;                               //@ end
}

function count(row) {
  let total = 0, left = 0, found = 0;        //@ none try
  for (const x of row) total += x;           //@ none try
  for (let i = 0; i < row.length - 1; i++) { //@ none try
    left += row[i];                          //@ none try
    if (2 * left === total) found++;         //@ none try
  }
  return found;                              //@ none try
}
`,
        java: `
class Solution {
  static int mostBalancedCuts(int[] stalls, int newcomer) {
    int[] row = stalls.clone();
    int best = count(row);                       //@ none
    for (int i = 0; i < row.length; i++) {
      row[i] = newcomer;                         //@ try
      int found = count(row);                    //@ try
      if (found > best) best = found;            //@ try best
      row[i] = stalls[i];                        //@ try
    }
    return best;                                 //@ end
  }

  static int count(int[] row) {
    long total = 0, left = 0;                    //@ none try
    int found = 0;                               //@ none try
    for (int x : row) total += x;                //@ none try
    for (int i = 0; i < row.length - 1; i++) {   //@ none try
      left += row[i];                            //@ none try
      if (2 * left == total) found++;            //@ none try
    }
    return found;                                //@ none try
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countCuts(const vector<int>& row) {
  long long total = 0, left = 0;                 //@ none try
  int found = 0;                                 //@ none try
  for (int x : row) total += x;                  //@ none try
  for (size_t i = 0; i + 1 < row.size(); i++) {  //@ none try
    left += row[i];                              //@ none try
    if (2 * left == total) found++;              //@ none try
  }
  return found;                                  //@ none try
}

int mostBalancedCuts(const vector<int>& stalls, int newcomer) {
  vector<int> row = stalls;
  int best = countCuts(row);                     //@ none
  for (size_t i = 0; i < row.size(); i++) {
    row[i] = newcomer;                           //@ try
    int found = countCuts(row);                  //@ try
    if (found > best) best = found;              //@ try best
    row[i] = stalls[i];                          //@ try
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'places-of-each-sum',
      name: 'Keep the places of each sum',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two lookups for each stall, and in each list found there a search by halving, at most 18 steps.',
      idea: [
        'Replacing a stall changes no sum in front of it. All sums behind it grow by the same d, the difference between the newcomer and the old stall. The total grows by d too.',
        'So in front of the stall, twice the old sum has to be the total plus d. Behind it, twice the old sum plus 2 · d has to be the total plus d. That is: twice the old sum is the total minus d.',
        'Write down once, for each value, the places where twice the sum has it. They come in order, so halving tells how many of them lie in front of the stall. The others lie behind.',
      ],
      right: 'For a fixed stall each place lies either in front of it or behind it, and for both kinds the condition asks for one value of the old sum. The two lists hold all places with these values. Counting the first one up to the stall and the second one from there on leaves out no place and takes none twice.',
      use: 'When several changes are asked for one after the other, each against the same row. The lists never have to be changed.',
      views: { stalls: { type: 'row', index: false, label: 'what each stall earns' }, places: { type: 'map', label: 'twice the sum: behind which stalls it stands' } },
      *steps({ stalls, newcomer }) {
        const n = stalls.length, bars = twice(stalls), total = add(stalls), where = new Map()
        range(0, n - 1).forEach((j) => where.set(bars[j], [...(where.get(bars[j]) ?? []), j + 1]))
        const pairs = [...where].map(([key, list]) => [t(key), list.join(', ')]), at = (v) => where.get(v) ?? []
        yield { at: 'places', say: 'For each place add up what lies in front of it and double it. Note the places under this number.', vars: { total }, stalls: { cells: stalls }, places: { pairs } }
        let best = at(total).length
        yield { at: 'none', say: `The total is ${t(total)}. ${best ? `Without a change ${places(best)} ${best === 1 ? 'stands' : 'stand'} under it` : 'Without a change nothing stands under it'}.`, vars: { total, best }, stalls: { cells: stalls }, places: { pairs, tone: { good: best ? [t(total)] : [] } } }
        for (let i = 0; i < n; i++) {
          const d = newcomer - stalls[i], front = at(total + d).filter((j) => j <= i).length, behind = at(total - d).filter((j) => j > i).length, more = front + behind > best
          if (more) best = front + behind
          const keys = [...new Set([total + d, total - d])].filter((v) => where.has(v)).map(t)
          yield {
            at: ['try', ...(more ? ['best'] : [])],
            say: d ? `Stall ${i + 1}: d is ${t(d)}. In front of it look under ${t(total + d)}, behind it under ${t(total - d)}. That gives ${front} + ${behind} = ${front + behind}.` : `Stall ${i + 1} earns ${t(newcomer)} already. Nothing changes: ${front} + ${behind} = ${front + behind}.`,
            vars: { best, front, behind }, stalls: { cells: stalls, tone: { now: [i], pair: range(0, i), kept: range(i + 1, n) } }, places: { pairs, tone: { now: keys } },
          }
        }
        yield { at: 'end', say: `All stalls are through. The most there can be is ${places(best)}.`, vars: { best }, stalls: { cells: stalls }, places: { pairs } }
        return best
      },
      code: {
        python: `
from bisect import bisect_right

def most_balanced_cuts(stalls, newcomer):
    places, left = {}, 0                                     #@ places
    for cut in range(1, len(stalls)):                        #@ places
        left += stalls[cut - 1]                              #@ places
        places.setdefault(2 * left, []).append(cut)          #@ places
    total = left + stalls[-1]                                #@ places
    best = len(places.get(total, []))                        #@ none
    for i in range(len(stalls)):
        d = newcomer - stalls[i]                             #@ try
        front = places.get(total + d, [])                    #@ try
        behind = places.get(total - d, [])                   #@ try
        found = bisect_right(front, i) + len(behind) - bisect_right(behind, i)  #@ try
        if found > best:                                     #@ try
            best = found                                     #@ best
    return best                                              #@ end
`,
        js: `
function mostBalancedCuts(stalls, newcomer) {
  const places = new Map(), none = [];                              //@ places
  let left = 0;                                                     //@ places
  for (let cut = 1; cut < stalls.length; cut++) {                   //@ places
    left += stalls[cut - 1];                                        //@ places
    if (!places.has(2 * left)) places.set(2 * left, []);            //@ places
    places.get(2 * left).push(cut);                                 //@ places
  }
  const total = left + stalls[stalls.length - 1];                   //@ places
  let best = (places.get(total) ?? none).length;                    //@ none
  for (let i = 0; i < stalls.length; i++) {
    const d = newcomer - stalls[i];                                 //@ try
    const front = places.get(total + d) ?? none;                    //@ try
    const behind = places.get(total - d) ?? none;                   //@ try
    const found = upTo(front, i) + behind.length - upTo(behind, i); //@ try
    if (found > best) best = found;                                 //@ try best
  }
  return best;                                                      //@ end
}

function upTo(list, i) {
  let low = 0, high = list.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (list[mid] <= i) low = mid + 1;
    else high = mid;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostBalancedCuts(int[] stalls, int newcomer) {
    Map<Long, List<Integer>> places = new HashMap<>();                      //@ places
    long left = 0;                                                          //@ places
    for (int cut = 1; cut < stalls.length; cut++) {                         //@ places
      left += stalls[cut - 1];                                              //@ places
      places.computeIfAbsent(2 * left, x -> new ArrayList<>(2)).add(cut);   //@ places
    }
    long total = left + stalls[stalls.length - 1];                          //@ places
    List<Integer> none = new ArrayList<>();                                 //@ places
    int best = places.getOrDefault(total, none).size();                     //@ none
    for (int i = 0; i < stalls.length; i++) {
      long d = newcomer - stalls[i];                                        //@ try
      List<Integer> front = places.getOrDefault(total + d, none);           //@ try
      List<Integer> behind = places.getOrDefault(total - d, none);          //@ try
      int found = upTo(front, i) + behind.size() - upTo(behind, i);         //@ try
      if (found > best) best = found;                                       //@ try best
    }
    return best;                                                            //@ end
  }

  static int upTo(List<Integer> list, int i) {
    int low = 0, high = list.size();
    while (low < high) {
      int mid = (low + high) / 2;
      if (list.get(mid) <= i) low = mid + 1;
      else high = mid;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int upTo(const vector<int>& list, int i) {
  return upper_bound(list.begin(), list.end(), i) - list.begin();
}

int mostBalancedCuts(const vector<int>& stalls, int newcomer) {
  unordered_map<long long, vector<int>> places;                      //@ places
  places.reserve(stalls.size());                                     //@ places
  long long left = 0;                                                //@ places
  for (int cut = 1; cut < (int)stalls.size(); cut++) {               //@ places
    left += stalls[cut - 1];                                         //@ places
    places[2 * left].push_back(cut);                                 //@ places
  }
  long long total = left + stalls.back();                            //@ places
  const vector<int> none;                                            //@ places
  auto at = [&](long long value) -> const vector<int>& {             //@ places
    auto it = places.find(value);
    return it == places.end() ? none : it->second;
  };
  int best = at(total).size();                                       //@ none
  for (int i = 0; i < (int)stalls.size(); i++) {
    long long d = newcomer - stalls[i];                              //@ try
    const vector<int>& front = at(total + d);                        //@ try
    const vector<int>& behind = at(total - d);                       //@ try
    int found = upTo(front, i) + (int)behind.size() - upTo(behind, i); //@ try
    if (found > best) best = found;                                  //@ try best
  }
  return best;                                                       //@ end
}
`,
      },
    },
    {
      id: 'two-counters',
      name: 'Count the sums in front and behind',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each place goes into the first counter once and moves over to the second one once. Each stall takes two lookups.',
      idea: [
        'Draw the doubled sums as bars. As the row stands, a place is balanced when its bar has the height of the total.',
        'A newcomer that earns d more splits this one line in two. Over the places in front of the stall the line rises by d. Over the places behind, which grow by 2 · d themselves, it is enough if the old bar reaches the total minus d.',
        'So walk through the row with two counters, one for the bars in front of the stall and one for those behind. At each stall look up one height in each of them. Then the place right behind this stall moves from one counter to the other.',
      ],
      right: 'While the walk stands at a stall, the first counter holds exactly the places in front of it and the second one the places behind: true at the first stall, where nothing lies in front, and kept true by moving one place per step. With the change d the places in front are balanced at the height total + d and those behind at total − d, so the two numbers add up to the count for this stall. The count without a change is taken before the walk.',
      use: 'The best choice for one question about one row. Two counters that hand over one entry at a time help wherever a place splits a list in two.',
      views: { stalls: { type: 'row', index: false, label: 'what each stall earns' }, sums: { type: 'row', bars: true, index: false, label: 'twice the sum up to each stall' } },
      *steps({ stalls, newcomer }) {
        const n = stalls.length, bars = twice(stalls), total = add(stalls), none = fits(bars, total)
        let best = 0
        yield { at: 'sums', say: 'Each bar is twice the sum up to its stall, for a rope right behind it. The last one does not count: no stall is left there.', vars: { total }, stalls: { cells: stalls }, sums: { cells: bars, tone: { gone: [n - 1] } } }
        best = none.length
        yield { at: 'none', say: `The line is the total, ${t(total)}. Without a change ${best ? `${best === 1 ? '1 bar ends' : `${best} bars end`}` : 'no bar ends'} on it.`, vars: { total, best }, stalls: { cells: stalls }, sums: { cells: bars, span: frames({ total: line(bars, 0, n - 2, 'now', total) }), tone: { good: none, gone: [n - 1] } } }
        for (let i = 0; i < n; i++) {
          const d = newcomer - stalls[i], a = fits(bars, total + d, 0, i), b = fits(bars, total - d, i, n - 1), fair = a.length + b.length, more = fair > best
          if (more) best = fair
          yield {
            at: ['try', ...(more ? ['best'] : []), ...(i < n - 1 ? ['move'] : [])],
            say: `${d ? `Stall ${i + 1}, ${t(stalls[i])} becomes ${t(newcomer)}: ${moves(d)}` : `Stall ${i + 1} earns ${t(newcomer)} already: nothing changes`}.${i ? ` In front a bar needs ${t(total + d)}.` : ' Nothing lies in front.'}${i < n - 1 ? ` Behind it needs ${t(total - d)}.` : ' Nothing lies behind.'} ${fair ? `${fair} ${fair === 1 ? 'does' : 'do'}${more ? ', the most so far' : ''}.` : 'None does.'}`,
            vars: { best, fair }, stalls: { cells: stalls, tone: { now: [i] } },
            sums: { cells: bars, span: frames({ front: line(bars, 0, i - 1, 'pair', total + d), behind: line(bars, i, n - 2, 'kept', total - d) }), tone: { good: [...a, ...b], gone: [n - 1] } },
          }
        }
        yield { at: 'end', say: `Each stall has been the changed one once. At most ${places(best)} can be balanced.`, vars: { best }, stalls: { cells: stalls }, sums: { cells: bars, span: {}, tone: { gone: [n - 1] } } }
        return best
      },
      code: {
        python: `
def most_balanced_cuts(stalls, newcomer):
    front, behind = {}, {}                                         #@ sums
    left, last = 0, len(stalls) - 1                                #@ sums
    for i in range(last):                                          #@ sums
        left += stalls[i]                                          #@ sums
        behind[2 * left] = behind.get(2 * left, 0) + 1             #@ sums
    total = left + stalls[last]                                    #@ sums
    best = behind.get(total, 0)                                    #@ none
    left = 0                                                       #@ none
    for i in range(last + 1):
        d = newcomer - stalls[i]                                   #@ try
        fair = front.get(total + d, 0) + behind.get(total - d, 0)  #@ try
        if fair > best:                                            #@ try
            best = fair                                            #@ best
        if i < last:                                               #@ try
            left += stalls[i]                                      #@ move
            behind[2 * left] -= 1                                  #@ move
            front[2 * left] = front.get(2 * left, 0) + 1           #@ move
    return best                                                    #@ end
`,
        js: `
function mostBalancedCuts(stalls, newcomer) {
  const front = new Map(), behind = new Map();                     //@ sums
  const count = (map, sum) => map.get(sum) ?? 0;                   //@ sums
  const last = stalls.length - 1;                                  //@ sums
  let left = 0;                                                    //@ sums
  for (let i = 0; i < last; i++) {                                 //@ sums
    left += stalls[i];                                             //@ sums
    behind.set(2 * left, count(behind, 2 * left) + 1);             //@ sums
  }
  const total = left + stalls[last];                               //@ sums
  let best = count(behind, total);                                 //@ none
  left = 0;                                                        //@ none
  for (let i = 0; i <= last; i++) {
    const d = newcomer - stalls[i];                                //@ try
    const fair = count(front, total + d) + count(behind, total - d); //@ try
    if (fair > best) best = fair;                                  //@ try best
    if (i < last) {                                                //@ try
      left += stalls[i];                                           //@ move
      behind.set(2 * left, count(behind, 2 * left) - 1);           //@ move
      front.set(2 * left, count(front, 2 * left) + 1);             //@ move
    }
  }
  return best;                                                     //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int mostBalancedCuts(int[] stalls, int newcomer) {
    Map<Long, Integer> front = new HashMap<>(), behind = new HashMap<>();  //@ sums
    int last = stalls.length - 1;                                          //@ sums
    long left = 0;                                                         //@ sums
    for (int i = 0; i < last; i++) {                                       //@ sums
      left += stalls[i];                                                   //@ sums
      behind.merge(2 * left, 1, Integer::sum);                             //@ sums
    }
    long total = left + stalls[last];                                      //@ sums
    int best = behind.getOrDefault(total, 0);                              //@ none
    left = 0;                                                              //@ none
    for (int i = 0; i <= last; i++) {
      long d = newcomer - stalls[i];                                       //@ try
      int fair = front.getOrDefault(total + d, 0)                          //@ try
          + behind.getOrDefault(total - d, 0);                             //@ try
      if (fair > best) best = fair;                                        //@ try best
      if (i < last) {                                                      //@ try
        left += stalls[i];                                                 //@ move
        behind.merge(2 * left, -1, Integer::sum);                          //@ move
        front.merge(2 * left, 1, Integer::sum);                            //@ move
      }
    }
    return best;                                                           //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int mostBalancedCuts(const vector<int>& stalls, int newcomer) {
  unordered_map<long long, int> front, behind;                         //@ sums
  front.reserve(stalls.size());                                        //@ sums
  behind.reserve(stalls.size());                                       //@ sums
  auto count = [](const unordered_map<long long, int>& map, long long sum) { //@ sums
    auto it = map.find(sum);
    return it == map.end() ? 0 : it->second;
  };
  int last = stalls.size() - 1;                                        //@ sums
  long long left = 0;                                                  //@ sums
  for (int i = 0; i < last; i++) {                                     //@ sums
    left += stalls[i];                                                 //@ sums
    behind[2 * left]++;                                                //@ sums
  }
  long long total = left + stalls[last];                               //@ sums
  int best = count(behind, total);                                     //@ none
  left = 0;                                                            //@ none
  for (int i = 0; i <= last; i++) {
    long long d = newcomer - stalls[i];                                //@ try
    int fair = count(front, total + d) + count(behind, total - d);     //@ try
    if (fair > best) best = fair;                                      //@ try best
    if (i < last) {                                                    //@ try
      left += stalls[i];                                               //@ move
      behind[2 * left]--;                                              //@ move
      front[2 * left]++;                                               //@ move
    }
  }
  return best;                                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only counts, without a change',
      js: `
function mostBalancedCuts(stalls, newcomer) {
  const total = stalls.reduce((a, b) => a + b, 0);
  let left = 0, found = 0;
  for (let i = 0; i < stalls.length - 1; i++) {
    left += stalls[i];
    if (2 * left === total) found++;
  }
  return found;
}
`,
    },
    {
      name: 'Takes every cut for one behind the stall',
      js: `
function mostBalancedCuts(stalls, newcomer) {
  const sums = new Map(), n = stalls.length;
  let left = 0;
  for (let i = 0; i < n - 1; i++) {
    left += stalls[i];
    sums.set(2 * left, (sums.get(2 * left) ?? 0) + 1);
  }
  const total = left + stalls[n - 1];
  let best = sums.get(total) ?? 0;
  for (const x of stalls) best = Math.max(best, sums.get(total - newcomer + x) ?? 0);
  return best;
}
`,
    },
    {
      name: 'Counts the cut right behind the stall as one in front',
      js: `
function mostBalancedCuts(stalls, newcomer) {
  const front = new Map(), behind = new Map(), n = stalls.length;
  let left = 0;
  for (let i = 0; i < n - 1; i++) {
    left += stalls[i];
    behind.set(2 * left, (behind.get(2 * left) ?? 0) + 1);
  }
  const total = left + stalls[n - 1];
  let best = behind.get(total) ?? 0;
  left = 0;
  for (let i = 0; i < n; i++) {
    if (i < n - 1) {
      left += stalls[i];
      behind.set(2 * left, behind.get(2 * left) - 1);
      front.set(2 * left, (front.get(2 * left) ?? 0) + 1);
    }
    const d = newcomer - stalls[i];
    best = Math.max(best, (front.get(total + d) ?? 0) + (behind.get(total - d) ?? 0));
  }
  return best;
}
`,
    },
    {
      name: 'Replaces a stall in any case',
      js: `
function mostBalancedCuts(stalls, newcomer) {
  const front = new Map(), behind = new Map(), n = stalls.length;
  let left = 0, best = 0;
  for (let i = 0; i < n - 1; i++) {
    left += stalls[i];
    behind.set(2 * left, (behind.get(2 * left) ?? 0) + 1);
  }
  const total = left + stalls[n - 1];
  left = 0;
  for (let i = 0; i < n; i++) {
    const d = newcomer - stalls[i];
    best = Math.max(best, (front.get(total + d) ?? 0) + (behind.get(total - d) ?? 0));
    left += stalls[i];
    behind.set(2 * left, (behind.get(2 * left) ?? 0) - 1);
    front.set(2 * left, (front.get(2 * left) ?? 0) + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Rounds half of an odd total down',
      js: `
function mostBalancedCuts(stalls, newcomer) {
  const front = new Map(), behind = new Map(), n = stalls.length;
  let left = 0;
  for (let i = 0; i < n - 1; i++) {
    left += stalls[i];
    behind.set(left, (behind.get(left) ?? 0) + 1);
  }
  const total = left + stalls[n - 1], half = (x) => Math.floor(x / 2);
  let best = behind.get(half(total)) ?? 0;
  left = 0;
  for (let i = 0; i < n; i++) {
    const d = newcomer - stalls[i];
    best = Math.max(best, (front.get(half(total + d)) ?? 0) + (behind.get(half(total - d)) ?? 0));
    left += stalls[i];
    behind.set(left, (behind.get(left) ?? 0) - 1);
    front.set(left, (front.get(left) ?? 0) + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Counts a cut behind the last stall',
      js: `
function mostBalancedCuts(stalls, newcomer) {
  const front = new Map(), behind = new Map(), n = stalls.length;
  let left = 0;
  for (let i = 0; i < n; i++) {
    left += stalls[i];
    behind.set(2 * left, (behind.get(2 * left) ?? 0) + 1);
  }
  const total = left;
  let best = behind.get(total) ?? 0;
  left = 0;
  for (let i = 0; i < n; i++) {
    const d = newcomer - stalls[i];
    best = Math.max(best, (front.get(total + d) ?? 0) + (behind.get(total - d) ?? 0));
    left += stalls[i];
    behind.set(2 * left, behind.get(2 * left) - 1);
    front.set(2 * left, (front.get(2 * left) ?? 0) + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      why: 'Two different sums only look alike in 32 bits when they are 2,147,483,648 apart. That takes more than two thousand stalls, so no small input can show it.',
      js: `
function mostBalancedCuts(stalls, newcomer) {
  const front = new Map(), behind = new Map(), n = stalls.length;
  let left = 0;
  for (let i = 0; i < n - 1; i++) {
    left = (left + stalls[i]) | 0;
    const key = (2 * left) | 0;
    behind.set(key, (behind.get(key) ?? 0) + 1);
  }
  const total = (left + stalls[n - 1]) | 0;
  let best = behind.get(total) ?? 0;
  left = 0;
  for (let i = 0; i < n; i++) {
    const d = newcomer - stalls[i];
    best = Math.max(best, (front.get((total + d) | 0) ?? 0) + (behind.get((total - d) | 0) ?? 0));
    if (i === n - 1) break;
    left = (left + stalls[i]) | 0;
    const key = (2 * left) | 0;
    behind.set(key, behind.get(key) - 1);
    front.set(key, (front.get(key) ?? 0) + 1);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using one counter for all places', text: 'The places in front of the new stall and those behind it need different sums, total plus d and total minus d. With one counter you mix the two kinds.', wrong: 'Takes every cut for one behind the stall', shows: { stalls: [5, 2], newcomer: 5 } },
    { title: 'Moving the place over too early', text: 'The rope right behind the changed stall has the new value on its left side. So it still belongs to the places behind. First look up, then move it to the other counter.', wrong: 'Counts the cut right behind the stall as one in front', shows: { stalls: [1, 4, 2], newcomer: 6 } },
    { title: 'Forgetting to leave the row alone', text: 'The change is allowed, not required. A row that is balanced in many places can lose all of them by a new stall, so count it once without a change.', wrong: 'Replaces a stall in any case', shows: { stalls: [2, -2, 5, -5], newcomer: 4 } },
    { title: 'Halving an odd total', text: 'If the total is odd, no place is balanced. A division that rounds finds some all the same, and with negative totals not every language rounds the same way. Doubling the sums avoids both.', wrong: 'Rounds half of an odd total down', shows: { stalls: [1, 2, 4], newcomer: 0 } },
    { title: 'Counting the end of the row as a place', text: 'If all stalls together earn 0, the rope behind the last one seems balanced, with nothing on the other side. But each sister needs a stall, so there are only n − 1 places.', wrong: 'Counts a cut behind the last stall', shows: { stalls: [3, 1, -4], newcomer: 9 } },
  ],
  questions: [
    { q: 'Why does the line move by d and not by 2 · d?', a: 'Twice the left side has to be the total, and the total grows by d. In front of the stall the left side stays, so its double must be d larger. Behind it the double grows by 2 · d on its own, one d more than needed, so the old double must be d smaller.' },
    { q: 'How do I find out which stall to replace?', a: 'Note the place of the stall whenever a new best count is found. If the count of the untouched row is never beaten, no stall is replaced.' },
    { q: 'What if the new stall may earn any amount?', a: 'Then you look for the d that fits most places at a given stall. The places in front ask for d = 2 · sum − total, those behind for d = total − 2 · sum. You would have to keep track of the most frequent value of both together, and that is a much harder question.' },
    { q: 'Could a sorted list take the place of the map?', a: 'Yes. Sort all doubled sums once and give each different one a number. Two plain arrays then do the counting. That costs n · log n for the sorting, but it cannot be slowed down by numbers that were chosen to clash in a hash map.' },
  ],
  related: ['place-where-both-sides-are-equal', 'count-stretches-with-given-sum', 'ways-to-cut-a-list-into-three-growing-parts'],
}
