const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const long = (k) => (k === 1 ? '1 night' : `${k} nights`)
// The answers under the lengths 1 to n, a gap where none is known yet
const table = (best, n, tone = {}) => ({
  rows: [range(0, n).map((k) => (Number.isFinite(best[k]) ? best[k] : null))], top: range(1, n + 1),
  tone: Object.fromEntries(Object.entries(tone).map(([name, ks]) => [name, ks.map((k) => [0, k - 1])])),
})

export default {
  rank: 10018,
  title: 'Best smallest value for every window size',
  also: ['maximum of minimum for every window size', 'max of mins of all subarray sizes', 'mike and feet'],
  level: 'hard',
  sections: ['arrays', 'sliding-window'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['monotonic stack', 'stack', 'union-find', 'sorting'],
  topics: ['stacks', 'arrays'],
  about: 'You camp for k nights in a row, and the coldest one counts. How warm can it be at best, for each k from 1 to n?',

  task: [
    'You want to go camping, and you have the forecast for the next nights: `nights[i]` is the temperature of night i, in hundredths of a degree. You will stay for some nights in a row. Your sleeping bag has to do for the coldest of them.',
    'You do not know yet how long your holiday will be. So work it out for every length `k` from 1 to the number of nights: if you choose the `k` nights in a row as well as possible, how warm is the coldest of them?',
    'Return a list with these temperatures. The first entry is for one night, the last one for all nights.',
  ],
  call: {
    name: 'coldestAtBest',
    takes: { nights: { type: 'int[]', label: 'Temperature of each night', min: -5000, max: 5000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nights: [6, 9, 4, 8, 7, 8, 3, 5] }, out: [9, 7, 7, 4, 4, 4, 3, 3], why: 'One night: the 9. Three nights: 8, 7, 8 with a coldest of 7, and two of these three are the best for two nights as well. With four nights the 4 cannot be avoided any more, or the 3 if you go later.' },
    { in: { nights: [-3, 4, 4, -1, 4] }, out: [4, 4, -1, -1, -3], why: 'Two nights with 4 lie side by side. Any three nights contain one below zero, and -1 is better than -3.' },
    { in: { nights: [2, 5, 6] }, out: [6, 5, 2], why: 'It gets warmer from night to night. So the best stay always ends with the last night, and each night more adds a colder one in front.' },
  ],
  limits: [
    { is: '1 to 200,000 nights', so: 'There are 20 billion stays of all lengths. And even one walk for each length is 200,000 walks over the whole row.' },
    { is: 'Temperatures between -5,000 and 5,000', so: 'They can be below zero, so a 0 is no good sign for “nothing known yet”. And many nights are equally cold.' },
  ],
  hints: [
    'Turn the question round. Do not ask for each length which night is the coldest. Ask for each night: how long can a stay be in which no night is colder than this one?',
    'If a stay of 5 nights is possible without going below 7 degrees, what does that say about stays of 4 nights, of 3, of 2?',
    'For each night you need the first colder one on its left and on its right. A stack with rising temperatures gives you both at the moment when a night is taken off.',
  ],
  asks: {
    views: { nights: { type: 'row', bars: true, label: 'temperature of each night' }, best: { type: 'grid', look: 'table', label: 'nights in a row, coldest at best' } },
    *steps({ nights }) {
      const n = nights.length
      const draw = (say, known, tone = {}, marks = {}) => ({ say, nights: { cells: nights, tone }, best: table(known, n, marks) })
      yield draw('Eight nights. How warm is the coldest one, if you stay for 1, 2, 3 and up to 8 of them in a row?', [])
      yield draw('For one night take the warmest: 9.', [9], { good: [1] }, { good: [1] })
      yield draw('For two nights the 9 does not help. The warmer night next to it has only 6, and the coldest counts.', [9], { now: [1], bad: [0] })
      yield draw('The 8 and the 7 are better, their coldest is 7.', [9, 7], { good: [3], now: [4] }, { good: [2] })
      yield draw('A third night with 8 costs nothing. So for three nights it is 7 as well.', [9, 7, 7], { good: [3, 5], now: [4] }, { good: [3] })
      yield draw('Four nights always contain the 4 or the 3, and the 4 is better.', [9, 7, 7, 4], { now: [2], good: [3, 4, 5] }, { good: [4] })
      yield draw('In this way each length gets its answer. If you stay for all eight nights, you cannot avoid the 3.', [9, 7, 7, 4, 4, 4, 3, 3], { now: [6] }, { good: range(1, 9) })
    },
  },
  hidden: [
    { name: 'A single night', in: { nights: [-7] }, breaks: 'Starting with 0 as the best so far. There is only one night, and it has -7 degrees.', catches: ['Starts every length at 0'] },
    { name: 'Warm nights far apart', in: { nights: [9, 1, 8, 2, 7] }, breaks: 'Taking the warmest nights wherever they are. The stay has to be in one piece, and between the warm ones lie cold ones.', catches: ['Takes the k warmest nights, wherever they are'] },
    { name: 'The same temperature every night', in: { nights: [4, 4, 4, 4] }, breaks: 'Stopping at a night of the same temperature. It is not colder, so the stay goes on, and all four answers are 4.', catches: ['Lets an equally cold night end the stay'] },
    { name: 'Always warmer', in: { nights: [1, 3, 5, 8] }, breaks: 'Forgetting most of the nights that are still on the stack at the end. Here all four wait until then.', catches: ['Takes only the coldest night from the stack at the end'] },
    { name: 'Two warm pieces', in: { nights: [8, 2, 6, 6, 6, 2] }, breaks: 'Making one good stay shorter and shorter. The best single night lies far from the best three nights.', catches: ['Cuts one long stay shorter step by step'] },
    { name: 'A weak offer for two nights', in: { nights: [5, 9, 1, 8, 7, 9] }, breaks: 'Filling only the empty places. For two nights the 5 offers itself, but two of the last three nights are never colder than 7.', catches: ['Fills only the empty lengths'] },
    { name: 'Three poor nights, four good ones', in: { nights: [2, 5, 4, 0, 7, 6, 8, 7] }, breaks: 'Believing an offer because it is there. The first three nights offer a 2 for this length, and the last four are all at 6 or more.', catches: ['Fills only the empty lengths'] },
    { name: 'One cold night in the middle', in: { nights: [6, 6, 6, 0, 6, 6, 6] }, breaks: 'Lengths for which no night makes an offer. From four nights on the 0 is always part of the stay.', catches: ['Leaves lengths without an offer empty'] },
    { name: 'All below zero', in: { nights: [-4, -2, -2, -5, -1] }, breaks: 'A 0 that means “nothing known yet”. It is warmer than all these nights, so it wins everywhere.', catches: ['Starts every length at 0'] },
    { name: 'Coldest and warmest possible', in: { nights: [5000, -5000, 5000, 5000, -5000] }, breaks: 'A start value that is a possible temperature. From three nights on the answer really is -5,000.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'One walk for each length or for each first night. That is 20 billion steps, no matter what the forecast says.', catches: ['a-walk-from-each-night', 'Takes the k warmest nights, wherever they are', 'Fills only the empty lengths'] },
    { name: 'Largest size, always warmer', size: 200000, make: 'worst', want: ({ nights }) => [...nights].reverse(), breaks: 'Ending each stay with a walk to the next colder night. All 200,000 nights lie on the stack before the first one is taken off.', catches: ['a-walk-from-each-night', 'Takes only the coldest night from the stack at the end'] },
    { name: 'Largest size, two temperatures', size: 200000, make: (r, n) => ({ nights: range(0, n).map((i) => (i === n >> 1 ? -5000 : 5000)) }), want: ({ nights }) => nights.map((_, k) => (k < nights.length >> 1 ? 5000 : -5000)), breaks: 'Going back over all nights of the same temperature again and again. Two pieces with about 100,000 equal nights each.', catches: ['a-walk-from-each-night', 'Lets an equally cold night end the stay'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ nights: n > 8 ? r.ints(n, -5000, 5000) : r.ints(n, r.pick([-5, 0, 1]), r.pick([3, 6, 9])) }),
  worst: (n) => ({ nights: range(0, n).map((i) => Math.floor((i * 10000) / n) - 5000) }),

  approaches: [
    {
      id: 'a-walk-from-each-night',
      name: 'A walk from each first night',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each walk goes to the end of the row. For 200,000 nights that is 200,000 · 200,001 / 2, about 20 billion steps.',
      idea: [
        'Choose the first night and let the stay get longer by one night at a time. On the way keep the coldest night so far. You do not have to look at the whole stay again, because one more night can only replace the coldest or not.',
        'After each step you know the coldest night of one stay of one certain length. If it is warmer than what this length has so far, note it there.',
      ],
      right: 'Each stay has a first night and a length, so the walks come past every stay once. Each length keeps the best of all its stays.',
      use: 'Up to a few thousand nights, and to check the quicker ways.',
      views: { nights: { type: 'row', bars: true, label: 'temperature of each night' }, best: { type: 'grid', look: 'table', label: 'nights in a row, coldest at best so far' } },
      *steps({ nights }) {
        const n = nights.length, best = Array(n).fill(-Infinity)
        yield { at: 'begin', say: `${n === 1 ? 'One night' : `${n} nights`}. No length from 1 to ${n} has an answer yet.`, vars: {}, nights: { cells: nights }, best: table(best, n) }
        for (let i = 0; i < n; i++) {
          let coldest = Infinity
          const better = [], lows = []
          for (let j = i; j < n; j++) {
            if (nights[j] < coldest) lows.push(j)
            coldest = Math.min(coldest, nights[j])
            if (coldest > best[j - i]) { best[j - i] = coldest; better.push(j - i + 1) }
          }
          yield {
            at: ['walk', 'note'],
            say: `From the ${nights[i]} on${lows.length > 1 ? `, the coldest so far falls to ${lows.slice(1, 5).map((j) => nights[j]).join(', then ')}${lows.length > 5 ? ' and on' : ''}` : ' no night is colder'}. ${better.length ? `Better than before for ${better.length === 1 ? long(better[0]) : `${spoken(better)} nights`}.` : 'No length gets better.'}`,
            vars: { i }, nights: { cells: nights, at: { i }, tone: { now: [i], pair: lows.slice(1), gone: range(0, i) } }, best: table(best, n, { good: better }),
          }
        }
        yield { at: 'done', say: 'All stays have been looked at, so these are the answers.', vars: {}, nights: { cells: nights }, best: table(best, n, { good: range(1, n + 1) }) }
        return best
      },
      code: {
        python: `
def coldest_at_best(nights):
    n = len(nights)
    best = [-5001] * n                           #@ begin
    for i in range(n):
        coldest = 5000                           #@ walk
        for j in range(i, n):                    #@ walk
            coldest = min(coldest, nights[j])    #@ walk
            best[j - i] = max(best[j - i], coldest)   #@ note
    return best                                  #@ done
`,
        js: `
function coldestAtBest(nights) {
  const n = nights.length;
  const best = Array(n).fill(-Infinity);         //@ begin
  for (let i = 0; i < n; i++) {
    let coldest = Infinity;                      //@ walk
    for (let j = i; j < n; j++) {                //@ walk
      coldest = Math.min(coldest, nights[j]);    //@ walk
      best[j - i] = Math.max(best[j - i], coldest);   //@ note
    }
  }
  return best;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] coldestAtBest(int[] nights) {
    int n = nights.length;
    int[] best = new int[n];                     //@ begin
    Arrays.fill(best, Integer.MIN_VALUE);        //@ begin
    for (int i = 0; i < n; i++) {
      int coldest = Integer.MAX_VALUE;           //@ walk
      for (int j = i; j < n; j++) {              //@ walk
        coldest = Math.min(coldest, nights[j]);  //@ walk
        best[j - i] = Math.max(best[j - i], coldest);   //@ note
      }
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> coldestAtBest(vector<int>& nights) {
  int n = nights.size();
  vector<int> best(n, INT_MIN);                  //@ begin
  for (int i = 0; i < n; i++) {
    int coldest = INT_MAX;                       //@ walk
    for (int j = i; j < n; j++) {                //@ walk
      coldest = min(coldest, nights[j]);         //@ walk
      best[j - i] = max(best[j - i], coldest);   //@ note
    }
  }
  return best;                                   //@ done
}
`,
      },
    },
    {
      id: 'from-warm-to-cold',
      name: 'Put the nights in from warm to cold',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. Joining a night with its neighbours takes a fixed number of steps, because only the two ends of each group are kept up to date. And each answer is written once.',
      idea: [
        'Begin with an empty calendar and put the nights into it, the warmest first. Nights side by side form a group. When a night comes in, it joins the groups on its left and right, and one larger group is left.',
        'The night that came in last is the coldest of all that are there. As soon as a group of `k` nights exists for the first time, a stay of `k` nights is possible, and its coldest night is this last one. It is the answer for `k`.',
        'To join quickly, write the length of each group at its first and its last night. A new night only has to look at the two places next to it.',
      ],
      right: 'Say the first group with at least k nights appears when a night with v degrees comes in. Then there is a stay of k nights in which no night is colder than v. Before that, all nights warmer than v were there already, and no k of them lay side by side. So no stay of k nights does without a night of v degrees or colder.',
      use: 'When the values are sorted anyway, or when you also want to know how the groups grow together. It needs no thought about equal values.',
      views: { nights: { type: 'row', bars: true, label: 'temperature of each night' }, best: { type: 'grid', look: 'table', label: 'nights in a row, coldest at best' } },
      *steps({ nights }) {
        const n = nights.length, best = [], there = new Set()
        yield { at: 'begin', say: 'The calendar is empty. The nights come in from warm to cold.', vars: {}, nights: { cells: nights, tone: { gone: range(0, n) } }, best: table(best, n) }
        for (const i of range(0, n).sort((a, b) => nights[b] - nights[a])) {
          let from = i, to = i
          while (there.has(from - 1)) from--
          while (there.has(to + 1)) to++
          there.add(i)
          const size = to - from + 1, fresh = range(best.length + 1, size + 1)
          for (const _ of fresh) best.push(nights[i])
          const group = range(from, to + 1).filter((j) => j !== i)
          yield {
            at: ['join', ...(fresh.length ? ['first'] : [])],
            say: `The ${nights[i]} comes in${group.length ? ` and ${from < i && i < to ? 'closes the gap between its neighbours' : 'joins its neighbour'}: a group of ${size}.` : ' and has no neighbour yet, so it is a group of 1.'} ${fresh.length ? `For ${fresh.length === 1 ? long(fresh[0]) : `${spoken(fresh)} nights`} ${fresh.length === 1 ? 'the answer is' : 'the answers are'} ${nights[i]}.` : `There was a group of ${best.length} before, so nothing is new.`}`,
            vars: { size }, nights: { cells: nights, tone: { now: [i], good: group, kept: [...there].filter((j) => j < from || j > to), gone: range(0, n).filter((j) => !there.has(j)) } }, best: table(best, n, { good: fresh }),
          }
          if (best.length === n) break
        }
        yield { at: 'done', say: `One group holds all nights, so every length from 1 to ${n} has its answer.`, vars: {}, nights: { cells: nights }, best: table(best, n, { good: range(1, n + 1) }) }
        return best
      },
      code: {
        python: `
def coldest_at_best(nights):
    n = len(nights)
    # The length of each group, at both of its ends. One empty place more on each side.
    length = [0] * (n + 2)                       #@ begin
    best = []                                    #@ begin
    for i in sorted(range(1, n + 1), key=lambda i: -nights[i - 1]):
        left, right = length[i - 1], length[i + 1]   #@ join
        size = left + 1 + right                  #@ join
        length[i - left] = length[i + right] = size   #@ join
        while len(best) < size:                  #@ join
            best.append(nights[i - 1])           #@ first
    return best                                  #@ done
`,
        js: `
function coldestAtBest(nights) {
  const n = nights.length;
  // The length of each group, at both of its ends. One empty place more on each side.
  const length = new Int32Array(n + 2);          //@ begin
  const best = [];                               //@ begin
  const order = nights.map((_, i) => i + 1).sort((a, b) => nights[b - 1] - nights[a - 1]);
  for (const i of order) {
    const left = length[i - 1], right = length[i + 1];   //@ join
    const size = left + 1 + right;               //@ join
    length[i - left] = length[i + right] = size;   //@ join
    while (best.length < size) {                 //@ join
      best.push(nights[i - 1]);                  //@ first
    }
  }
  return best;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] coldestAtBest(int[] nights) {
    int n = nights.length, done = 0;
    // The length of each group, at both of its ends. One empty place more on each side.
    int[] length = new int[n + 2];               //@ begin
    int[] best = new int[n];                     //@ begin
    Integer[] order = new Integer[n];
    for (int i = 0; i < n; i++) order[i] = i + 1;
    Arrays.sort(order, (a, b) -> nights[b - 1] - nights[a - 1]);
    for (int i : order) {
      int left = length[i - 1], right = length[i + 1];   //@ join
      int size = left + 1 + right;               //@ join
      length[i - left] = length[i + right] = size;   //@ join
      while (done < size) {                      //@ join
        best[done++] = nights[i - 1];            //@ first
      }
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> coldestAtBest(vector<int>& nights) {
  int n = nights.size();
  // The length of each group, at both of its ends. One empty place more on each side.
  vector<int> length(n + 2);                     //@ begin
  vector<int> best;                              //@ begin
  vector<int> order(n);
  iota(order.begin(), order.end(), 1);
  auto warmer = [&](int a, int b) { return nights[a - 1] > nights[b - 1]; };
  sort(order.begin(), order.end(), warmer);
  for (int i : order) {
    int left = length[i - 1], right = length[i + 1];   //@ join
    int size = left + 1 + right;                 //@ join
    length[i - left] = length[i + right] = size;   //@ join
    while ((int) best.size() < size) {           //@ join
      best.push_back(nights[i - 1]);             //@ first
    }
  }
  return best;                                   //@ done
}
`,
      },
    },
    {
      id: 'an-offer-from-each-night',
      name: 'An offer from each night, then pass them on',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each night goes onto the stack once and comes off once. After that one walk over the n lengths is left.',
      idea: [
        'Each night makes one offer: “As the coldest night I can be part of a stay of this length.” The stay goes to the left and to the right until just before the first colder night.',
        'A stack finds both ends. It keeps nights that get warmer from bottom to top. When a colder or equally cold one comes, it is the end on the right for all warmer ones at the top, and they are taken off. For each of them the end on the left is the night that lies below it.',
        'Many lengths get no offer or only a poor one. But a good stay of 5 nights contains good ones of 4. So go from the longest length down and let each one take over the value of the next longer one if that is warmer.',
      ],
      right: 'Take the best stay of k nights, and let v be its coldest night. The longest stay around this night without a colder one contains it, so v is offered for k or for something longer, and passing on brings it down to k. On the other hand nothing too warm can arrive: what is offered for a longer stay is true for each part of it as well. If equally cold nights take each other off, the last of them still gets the whole stay.',
      use: 'For the largest inputs. The two parts, a territory for each value and passing on from long to short, help in many questions about all lengths at once.',
      views: { nights: { type: 'row', bars: true, label: 'temperature of each night' }, stack: { type: 'stack', label: 'waiting nights, by temperature' }, best: { type: 'grid', look: 'table', label: 'nights in a row, warmest offer' } },
      *steps({ nights }) {
        const n = nights.length, best = Array(n).fill(-Infinity), stack = []
        const draw = (at, say, vars, tone, marks, span = {}) => ({ at, say, vars, nights: { cells: nights, tone, span }, stack: { cells: stack.map((j) => nights[j]) }, best: table(best, n, marks) })
        yield draw('begin', 'No night waits on the stack, and no length has an offer.', {}, {}, {})
        for (let i = 0; i <= n; i++) {
          const off = []
          let better = false
          while (stack.length && (i === n || nights[stack.at(-1)] >= nights[i])) {
            const j = stack.pop(), size = i - (stack.length ? stack.at(-1) : -1) - 1
            off.push([j, size])
            if (nights[j] > best[size - 1]) { best[size - 1] = nights[j]; better = true }
          }
          if (i < n) stack.push(i)
          const offers = off.slice(0, 4).map(([j, size]) => `the ${nights[j]} for ${long(size)}`)
          yield draw([...(i < n ? ['push'] : []), ...(off.length ? ['off'] : [])],
            i < n
              ? off.length ? `${nights[i]} is ${off.some(([j]) => nights[j] === nights[i]) ? 'not warmer' : 'colder'} than the top. Offers: ${spoken(offers)}${off.length > 4 ? ', and so on' : ''}.` : stack.length > 1 ? `${nights[i]} is warmer than the ${nights[stack.at(-2)]} before it, so nothing ends here. It goes on top.` : `The ${nights[i]} is the first night on the stack.`
              : `No more nights, so all that wait make their offers: ${spoken(offers)}${off.length > 4 ? ', and so on' : ''}.`,
            i < n ? { i } : {}, { now: i < n ? [i] : [], pair: off.map(([j]) => j), kept: stack.filter((j) => j !== i) }, { now: off.map(([, size]) => size) })
        }
        const empty = range(1, n + 1).filter((k) => best[k - 1] === -Infinity), weak = []
        for (let k = n - 1; k > 0; k--) if (best[k] > best[k - 1]) { if (best[k - 1] > -Infinity) weak.push(k); best[k - 1] = best[k] }
        if (n > 1) yield draw('pass', `From long to short, each length takes the value of the next longer one if it is warmer. ${empty.length ? `That fills ${spoken(empty)}` : 'No length was empty'}${weak.length ? `, and for ${spoken(weak)} it beats ${weak.length > 1 ? 'their' : 'its'} own offer` : ''}.`, {}, {}, { now: empty, good: weak })
        yield draw('done', 'Now each length has the best that is possible.', {}, {}, { good: range(1, n + 1) })
        return best
      },
      code: {
        python: `
def coldest_at_best(nights):
    n = len(nights)
    best = [-5001] * (n + 1)                     #@ begin
    stack = []                                   #@ begin
    for i in range(n + 1):
        while stack and (i == n or nights[stack[-1]] >= nights[i]):
            night = nights[stack.pop()]          #@ off
            size = i - (stack[-1] if stack else -1) - 1   #@ off
            best[size] = max(best[size], night)  #@ off
        if i < n:
            stack.append(i)                      #@ push
    for k in range(n - 1, 0, -1):
        best[k] = max(best[k], best[k + 1])      #@ pass
    return best[1:]                              #@ done
`,
        js: `
function coldestAtBest(nights) {
  const n = nights.length;
  const best = Array(n + 1).fill(-Infinity);     //@ begin
  const stack = [];                              //@ begin
  for (let i = 0; i <= n; i++) {
    while (stack.length && (i === n || nights[stack.at(-1)] >= nights[i])) {
      const night = nights[stack.pop()];         //@ off
      const size = i - (stack.at(-1) ?? -1) - 1;   //@ off
      best[size] = Math.max(best[size], night);  //@ off
    }
    if (i < n) stack.push(i);                    //@ push
  }
  for (let k = n - 1; k > 0; k--) {
    best[k] = Math.max(best[k], best[k + 1]);    //@ pass
  }
  return best.slice(1);                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] coldestAtBest(int[] nights) {
    int n = nights.length, height = 0;
    int[] best = new int[n + 1];                 //@ begin
    Arrays.fill(best, Integer.MIN_VALUE);        //@ begin
    int[] stack = new int[n];                    //@ begin
    for (int i = 0; i <= n; i++) {
      while (height > 0 && (i == n || nights[stack[height - 1]] >= nights[i])) {
        int night = nights[stack[--height]];     //@ off
        int size = i - (height > 0 ? stack[height - 1] : -1) - 1;   //@ off
        best[size] = Math.max(best[size], night);   //@ off
      }
      if (i < n) stack[height++] = i;            //@ push
    }
    for (int k = n - 1; k > 0; k--) {
      best[k] = Math.max(best[k], best[k + 1]);  //@ pass
    }
    return Arrays.copyOfRange(best, 1, n + 1);   //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> coldestAtBest(vector<int>& nights) {
  int n = nights.size();
  vector<int> best(n + 1, INT_MIN);              //@ begin
  vector<int> stack;                             //@ begin
  for (int i = 0; i <= n; i++) {
    while (!stack.empty() && (i == n || nights[stack.back()] >= nights[i])) {
      int night = nights[stack.back()];          //@ off
      stack.pop_back();                          //@ off
      int size = i - (stack.empty() ? -1 : stack.back()) - 1;   //@ off
      best[size] = max(best[size], night);       //@ off
    }
    if (i < n) stack.push_back(i);               //@ push
  }
  for (int k = n - 1; k > 0; k--) {
    best[k] = max(best[k], best[k + 1]);         //@ pass
  }
  return vector<int>(best.begin() + 1, best.end());   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the k warmest nights, wherever they are',
      js: `
function coldestAtBest(nights) {
  return [...nights].sort((a, b) => b - a);
}
`,
    },
    {
      name: 'Leaves lengths without an offer empty',
      js: `
function coldestAtBest(nights) {
  const n = nights.length, best = Array(n + 1).fill(-5001), stack = [];
  for (let i = 0; i <= n; i++) {
    while (stack.length && (i === n || nights[stack.at(-1)] >= nights[i])) {
      const night = nights[stack.pop()], size = i - (stack.at(-1) ?? -1) - 1;
      best[size] = Math.max(best[size], night);
    }
    stack.push(i);
  }
  return best.slice(1);
}
`,
    },
    {
      name: 'Fills only the empty lengths',
      js: `
function coldestAtBest(nights) {
  const n = nights.length, best = Array(n + 1).fill(-5001), stack = [];
  for (let i = 0; i <= n; i++) {
    while (stack.length && (i === n || nights[stack.at(-1)] >= nights[i])) {
      const night = nights[stack.pop()], size = i - (stack.at(-1) ?? -1) - 1;
      best[size] = Math.max(best[size], night);
    }
    stack.push(i);
  }
  for (let k = n - 1; k > 0; k--) if (best[k] === -5001) best[k] = best[k + 1];
  return best.slice(1);
}
`,
    },
    {
      name: 'Lets an equally cold night end the stay',
      js: `
function coldestAtBest(nights) {
  const n = nights.length, best = Array(n + 1).fill(-5001), left = Array(n).fill(-1), right = Array(n).fill(n);
  const stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length && nights[stack.at(-1)] >= nights[i]) right[stack.pop()] = i;
    if (stack.length) left[i] = stack.at(-1);
    if (i && nights[i - 1] === nights[i]) left[i] = i - 1;
    stack.push(i);
  }
  for (let i = 0; i < n; i++) best[right[i] - left[i] - 1] = Math.max(best[right[i] - left[i] - 1], nights[i]);
  for (let k = n - 1; k > 0; k--) best[k] = Math.max(best[k], best[k + 1]);
  return best.slice(1);
}
`,
    },
    {
      name: 'Starts every length at 0',
      js: `
function coldestAtBest(nights) {
  const n = nights.length, best = Array(n + 1).fill(0), stack = [];
  for (let i = 0; i <= n; i++) {
    while (stack.length && (i === n || nights[stack.at(-1)] >= nights[i])) {
      const night = nights[stack.pop()], size = i - (stack.at(-1) ?? -1) - 1;
      best[size] = Math.max(best[size], night);
    }
    stack.push(i);
  }
  for (let k = n - 1; k > 0; k--) best[k] = Math.max(best[k], best[k + 1]);
  return best.slice(1);
}
`,
    },
    {
      name: 'Takes only the coldest night from the stack at the end',
      js: `
function coldestAtBest(nights) {
  const n = nights.length, best = Array(n + 1).fill(-5001), stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length && nights[stack.at(-1)] >= nights[i]) {
      const night = nights[stack.pop()], size = i - (stack.at(-1) ?? -1) - 1;
      best[size] = Math.max(best[size], night);
    }
    stack.push(i);
  }
  best[n] = nights[stack[0]];
  for (let k = n - 1; k > 0; k--) best[k] = Math.max(best[k], best[k + 1]);
  return best.slice(1);
}
`,
    },
    {
      name: 'Cuts one long stay shorter step by step',
      js: `
function coldestAtBest(nights) {
  const n = nights.length, lows = Array(n);
  let from = 0, to = n - 1;
  const ends = [];
  for (let k = n; k > 0; k--) {
    ends.push([from, to, k]);
    if (nights[from] < nights[to]) from++;
    else to--;
  }
  let low = Infinity, a = ends.at(-1)[0], b = a - 1;
  for (const [f, t, k] of ends.reverse()) {
    while (a > f) low = Math.min(low, nights[--a]);
    while (b < t) low = Math.min(low, nights[++b]);
    lows[k - 1] = low;
  }
  return lows;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when each night has made its offer', text: 'Most lengths get no offer at all. They have to take over the value of the next longer one, because every part of a stay is at least as warm as the whole stay.', wrong: 'Leaves lengths without an offer empty', shows: { nights: [6, 6, 6, 0, 6, 6, 6] } },
    { title: 'Passing on only to empty lengths', text: 'A length can have an offer and still do better with a part of a longer stay. So compare always, and not only where nothing has been written yet.', wrong: 'Fills only the empty lengths', shows: { nights: [5, 9, 1, 8, 7, 9] } },
    { title: 'Ending a stay at an equally cold night', text: 'Only a colder night ends the stay. With a stack one side may end at equal nights, because then one of them still gets the whole length. If both sides do, nobody gets it.', wrong: 'Lets an equally cold night end the stay', shows: { nights: [4, 4, 4, 4] } },
    { title: 'Leaving nights on the stack', text: 'At the end of the row some nights still wait, because nothing colder came. All of them make an offer, not only the coldest at the bottom. Act as if an icy night came after the last one.', wrong: 'Takes only the coldest night from the stack at the end', shows: { nights: [1, 3, 5, 8] } },
    { title: 'Taking 0 for “nothing yet”', text: 'Nights can be below zero, and then a 0 is warmer than every real answer. Begin with something colder than any night can be.', wrong: 'Starts every length at 0', shows: { nights: [-4, -2, -2, -5, -1] } },
    { title: 'Shortening the best long stay', text: 'The best stay of three nights does not have to lie inside the best one of eight, if you always drop the colder end. Which end is the right one depends on nights further inside.', wrong: 'Cuts one long stay shorter step by step', shows: { nights: [8, 2, 6, 6, 6, 2] } },
  ],
  questions: [
    { q: 'Why do the answers never get warmer with more nights?', a: 'Because you can always leave one night out. If a stay of k + 1 nights never gets colder than v, then neither do its first k nights. So the answer for k is at least as warm as the one for k + 1.' },
    { q: 'Can I run the window with a fixed size once for each length?', a: 'A window of fixed size with a double ended queue takes one walk over the row. For each of the 200,000 lengths that is a walk again, 20 billion steps in all. The offers answer all lengths in one go.' },
    { q: 'How do I find where the best stay begins?', a: 'Store with each offer where it begins: one place after the next colder night on the left. When a length takes over the value of the next longer one, it takes over the beginning too.' },
    { q: 'What if I want the coldest possible “warmest night” instead?', a: 'Turn the signs of all numbers round, run the same program, and turn the signs of the answers back. Or turn round every comparison.' },
    { q: 'Is this the same as the largest rectangle under a skyline?', a: 'The first half is. There each house also rules a stretch in which nothing is lower, and height times length is compared. Here each length keeps its own best height. With these answers the largest rectangle is the largest product of a length and its value.' },
  ],
  related: ['largest-rectangle-under-a-skyline', 'smallest-value-in-a-fixed-range', 'largest-value-in-every-window', 'next-larger-value-to-the-right'],
}
