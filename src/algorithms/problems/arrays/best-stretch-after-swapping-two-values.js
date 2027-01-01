const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const plus = (a, b) => (b < 0 ? `${t(a)} − ${-b}` : `${t(a)} + ${b}`)
const flip = (list) => [...list].reverse()
const swapped = (acts, i, j) => { const row = [...acts]; if (j >= 0) [row[i], row[j]] = [row[j], row[i]]; return row }
// The evening from the front or from the back: where the act stands that comes at step k
const seat = (n, back) => (k) => (back ? n - 1 - k : k)
const between = (a, b) => range(Math.min(a, b), Math.max(a, b) + 1)
const part = (a, b) => [Math.min(a, b), Math.max(a, b)]

export default {
  rank: 1012,
  title: 'Best stretch after swapping two values',
  also: ['maximum subarray sum after at most one swap', 'swap two elements to maximise the subarray sum', 'best subarray with one exchange'],
  level: 'hard',
  sections: ['dp-sequences'],
  parts: { arrays: 'best-subarray' },
  tags: ['dynamic programming', 'prefix sums'],
  topics: ['arrays'],
  about: 'Two acts of a festival may change places before a channel shows one part of the evening live. What is the best it can get?',

  task: [
    'A festival evening has its acts in a fixed order. The list `acts` says how many viewers each act brings to a television channel, in thousands. A number below 0 means that so many switch off.',
    'The channel shows one part of the evening live: a single act, or several that follow each other without a gap. The sum of their numbers is what counts.',
    'Before the evening two acts may change places with each other, once. It is also allowed to leave the order as it is. Return the largest sum the channel can reach.',
  ],
  call: {
    name: 'bestAfterSwap',
    takes: { acts: { type: 'int[]', label: 'Viewers each act brings', min: -1000000, max: 1000000, least: 2, upTo: 200000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { acts: [4, 6, -7, 6, -5, 3, 1] }, out: 19, why: 'Let −7 and 3 change places. The evening is then 4, 6, 3, 6, −5, −7, 1, and its first four acts bring 19. Both 6s are in this part already, so neither of them could come in for the −7.' },
    { in: { acts: [7, -9, -2, 5, 3] }, out: 15, why: 'Let 7 and −2 change places. The last three acts are then 7, 5 and 3.' },
    { in: { acts: [2, 6, 1] }, out: 9, why: 'The channel shows the whole evening. Nobody is left outside who could come in, so an exchange changes nothing.' },
  ],
  limits: [
    { is: '2 to 200,000 acts', so: 'There are 20 billion exchanges and as many parts. Trying one against the other is out of the question.' },
    { is: '-1,000,000 to 1,000,000 for each act', so: 'The sum can reach 200,000,000,000 and needs 64 bits.' },
  ],
  hints: [
    'Take the part that is shown in the end. What can an exchange do for it if both acts lie inside, if both lie outside, and if one lies inside and one outside?',
    'So one act leaves the part and one from outside comes in. Say the new one stands somewhere in front of the part. Which one would you take?',
    'Walk from left to right and keep the best act so far in your hand, while the part behind it grows. At some act you put it down in its place. Which sums do you need from one act to the next?',
  ],
  asks: {
    views: { acts: { type: 'row', index: false, label: 'viewers each act brings' } },
    *steps({ acts }) {
      const after = swapped(acts, 2, 5)
      const draw = (say, cells, live, tone = {}) => ({ say, acts: { cells, tone, span: live ? { live } : {} } })
      yield draw('Seven acts of an evening. Four of them bring viewers, two drive some away, the last brings a few.', acts)
      yield draw('In this order the best live part is the first two acts: 4 + 6 = 10.', acts, [0, 1], { good: [0, 1] })
      yield draw('Acts that do not follow each other cannot be shown together.', acts, null, { bad: [0, 3, 5] })
      yield draw('But two acts may change places first, here −7 and 3.', after, null, { now: [2, 5] })
      yield draw('Now the first four acts bring 4 + 6 + 3 + 6 = 19.', after, [0, 3], { good: range(0, 4) })
      yield draw('No other exchange and no other part gives more. Return 19.', after, [0, 3], { good: range(0, 4) })
    },
  },
  hidden: [
    { name: 'The new one comes from behind', in: { acts: [5, -9, 6] }, breaks: 'Looking for the new act in front of the part only. Here the 6 has to come forward, next to the 5.', catches: ['Leaves the order as it is'] },
    { name: 'The best act is inside already', in: { acts: [-3, 9, -2, 8, -3] }, breaks: 'Letting the best act of all come in for the −2, although it stands in the same part. Nobody can be on stage twice.', catches: ['Brings in an act that is there already'] },
    { name: 'Everybody is on', in: { acts: [4, 7] }, breaks: 'Exchanging in any case. An act from outside needs an outside, so one of the two would have to go.', catches: ['Exchanges in any case'] },
    { name: 'All drive viewers away', in: { acts: [-6, -2, -9] }, breaks: 'Starting with a best sum of 0. At least one act has to be shown, and the best single one brings −2.', catches: ['Starts with a best sum of 0'] },
    { name: 'The best part is the wrong one', in: { acts: [5, 5, 3, -8, -3, 7, -7] }, breaks: 'Taking the best part as it is and improving it. The 3 would leave and the 7 come in, but in place of the −8 the 7 brings more.', catches: ['Improves the best part of the old order'] },
    { name: 'Two acts far apart', in: { acts: [9, -4, -4, 5, -1, 6] }, breaks: 'Looking only behind the part for a new act. The 9 stands in front of it, and it has to jump over two bad acts.', catches: ['Looks for the new act only behind the part'] },
    { name: 'Largest size, 1,000,000 everywhere', size: 200000, make: (r, n) => ({ acts: Array(n).fill(1000000) }), want: ({ acts }) => acts.length * 1000000, breaks: 'A sum in 32 bits, and trying every part with every exchange. The whole evening brings 200 billion.', catches: ['every-part', 'Adds up in 32 bits', 'Exchanges in any case'] },
    { name: 'Largest size, -1,000,000 everywhere', size: 200000, make: (r, n) => ({ acts: Array(n).fill(-1000000) }), want: () => -1000000, breaks: 'A start value that is too large for an evening on which every act is as bad as it can be.', catches: ['every-part', 'Starts with a best sum of 0'] },
    { name: 'Largest size, one bad act in the middle', size: 200000, make: (r, n) => ({ acts: range(0, n).map((i) => (i === n >> 1 ? -1000000 : i === n - 1 ? 7 : i === n - 2 ? -20 : 1000)) }), want: ({ acts: { length: n } }) => (n - 3) * 1000 + 7, breaks: 'Bringing in a 1,000, which stands in the part already. Only the 7 at the very end is free to come.', catches: ['every-part', 'Brings in an act that is there already', 'Leaves the order as it is'] },
    { name: 'Largest size, good acts at both ends', size: 200000, make: (r, n) => ({ acts: range(0, n).map((i) => (i === 0 ? 1000000 : i < n >> 1 ? -5 : i === (n >> 1) + 2 ? -900000 : 9)) }), want: ({ acts: { length: n } }) => 1000000 + 9 * (n - (n >> 1) - 1), breaks: 'Looking for the new act only behind the part. It stands at the very beginning, 100,000 acts away.', catches: ['every-part', 'Looks for the new act only behind the part', 'Leaves the order as it is'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying every part, and every rule that looks at the old order first and exchanges afterwards.', catches: ['every-part', 'Leaves the order as it is'] },
  ],
  random: (r, n = r.int(2, 8)) => ({ acts: r.ints(n, n > 8 ? -1000000 : -9, n > 8 ? 1000000 : 7) }),
  worst: (n) => ({ acts: range(0, n).map((i) => ((i * 5) % 11) - 5) }),

  approaches: [
    {
      id: 'every-part',
      name: 'Improve every part by one exchange',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n · (n + 1) / 2 parts, about 20 billion for 200,000 acts. Each of them takes an addition and a few comparisons.',
      idea: [
        'An exchange inside the part, or outside of it, leaves its sum alone. Only when one act leaves and another comes in from outside something changes. Then the worst one should leave, and the best one from outside should come.',
        'So go through all parts. While a part grows to the right, keep its sum and its worst act. The best act in front of it is known from before, and the best one behind it from a list that is filled once from the right.',
      ],
      right: 'Every part is looked at. For a fixed part, the sum after an exchange is the old sum minus the act that leaves plus the one that comes in. Both choices are free of each other, so the smallest number inside and the largest one outside give the most. If that does not help, the part stays as it is.',
      use: 'For up to some thousand acts, and to test the two quick ways.',
      views: { acts: { type: 'row', index: false, label: 'part, and who leaves and who comes in' } },
      *steps({ acts }) {
        const n = acts.length, behind = Array(n + 1).fill(-Infinity)
        for (let i = n - 1; i >= 0; i--) behind[i] = Math.max(behind[i + 1], acts[i])
        let best = -Infinity, front = -Infinity
        yield { at: 'behind', say: 'Note for each place the best act from there to the end. Then let the part begin at each act once.', vars: {}, acts: { cells: acts } }
        for (let first = 0; first < n; first++) {
          let sum = 0, low = Infinity, top = null
          const old = best
          for (let last = first; last < n; last++) {
            sum += acts[last]
            low = Math.min(low, acts[last])
            const gain = Math.max(front, behind[last + 1]) - low, value = sum + Math.max(0, gain)
            if (!top || value > top.value) top = { value, sum, last, low, gain, come: Math.max(front, behind[last + 1]) }
            if (value > best) best = value
          }
          const inside = range(first, top.last + 1), leaves = first + acts.slice(first, top.last + 1).indexOf(top.low), comes = acts.findIndex((x, i) => x === top.come && (i < first || i > top.last))
          yield {
            at: ['grow', ...(best > old ? ['best'] : []), 'front'],
            say: `The best part that begins with ${first === 0 ? 'the first act' : `act ${first + 1}`} brings ${t(top.sum)}${top.gain > 0 ? `. ${t(top.low)} leaves and ${t(top.come)} comes in: ${t(top.value)}` : ', and no exchange helps'}.${best > old && first ? ' That is the most so far.' : ''}`,
            vars: { best }, acts: { cells: acts, span: { part: [first, top.last] }, tone: top.gain > 0 ? { kept: inside.filter((i) => i !== leaves), bad: [leaves], now: [comes] } : { kept: inside } },
          }
          front = Math.max(front, acts[first])
        }
        yield { at: 'end', say: `All parts are through. The channel can reach ${t(best)}.`, vars: { best }, acts: { cells: acts, span: {} } }
        return best
      },
      code: {
        python: `
def best_after_swap(acts):
    n, none = len(acts), float('-inf')                        #@ behind
    behind = [none] * (n + 1)                                 #@ behind
    for i in range(n - 1, -1, -1):                            #@ behind
        behind[i] = max(behind[i + 1], acts[i])               #@ behind
    best = front = none                                       #@ behind
    for first in range(n):
        total, low = 0, acts[first]                           #@ grow
        for last in range(first, n):                          #@ grow
            total += acts[last]                               #@ grow
            low = min(low, acts[last])                        #@ grow
            come = max(front, behind[last + 1], low)          #@ grow
            if total - low + come > best:                     #@ grow
                best = total - low + come                     #@ best
        front = max(front, acts[first])                       #@ front
    return best                                               #@ end
`,
        js: `
function bestAfterSwap(acts) {
  const n = acts.length, behind = Array(n + 1).fill(-Infinity);  //@ behind
  for (let i = n - 1; i >= 0; i--) {                             //@ behind
    behind[i] = Math.max(behind[i + 1], acts[i]);                //@ behind
  }
  let best = -Infinity, front = -Infinity;                       //@ behind
  for (let first = 0; first < n; first++) {
    let total = 0, low = acts[first];                            //@ grow
    for (let last = first; last < n; last++) {                   //@ grow
      total += acts[last];                                       //@ grow
      if (acts[last] < low) low = acts[last];                    //@ grow
      const come = Math.max(front, behind[last + 1], low);       //@ grow
      if (total - low + come > best) best = total - low + come;  //@ grow best
    }
    front = Math.max(front, acts[first]);                        //@ front
  }
  return best;                                                   //@ end
}
`,
        java: `
class Solution {
  static long bestAfterSwap(int[] acts) {
    int n = acts.length, none = Integer.MIN_VALUE;                       //@ behind
    int[] behind = new int[n + 1];                                       //@ behind
    behind[n] = none;                                                    //@ behind
    for (int i = n - 1; i >= 0; i--) {                                   //@ behind
      behind[i] = Math.max(behind[i + 1], acts[i]);                      //@ behind
    }
    long best = Long.MIN_VALUE;                                          //@ behind
    int front = none;                                                    //@ behind
    for (int first = 0; first < n; first++) {
      long total = 0;                                                    //@ grow
      int low = acts[first];                                             //@ grow
      for (int last = first; last < n; last++) {                         //@ grow
        total += acts[last];                                             //@ grow
        low = Math.min(low, acts[last]);                                 //@ grow
        int come = Math.max(Math.max(front, behind[last + 1]), low);     //@ grow
        if (total - low + come > best) best = total - low + come;        //@ grow best
      }
      front = Math.max(front, acts[first]);                              //@ front
    }
    return best;                                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long bestAfterSwap(const vector<int>& acts) {
  int n = acts.size();                                             //@ behind
  vector<int> behind(n + 1, INT_MIN);                              //@ behind
  for (int i = n - 1; i >= 0; i--) {                               //@ behind
    behind[i] = max(behind[i + 1], acts[i]);                       //@ behind
  }
  long long best = LLONG_MIN;                                      //@ behind
  int front = INT_MIN;                                             //@ behind
  for (int first = 0; first < n; first++) {
    long long total = 0;                                           //@ grow
    int low = acts[first];                                         //@ grow
    for (int last = first; last < n; last++) {                     //@ grow
      total += acts[last];                                         //@ grow
      low = min(low, acts[last]);                                  //@ grow
      int come = max({front, behind[last + 1], low});              //@ grow
      if (total - low + come > best) best = total - low + come;    //@ grow best
    }
    front = max(front, acts[first]);                               //@ front
  }
  return best;                                                     //@ end
}
`,
      },
    },
    {
      id: 'who-comes-in',
      name: 'Choose who comes in',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks with four numbers. The list that is turned round for the second one takes the memory.',
      idea: [
        'Hold on to the act that comes in, and say that it stands behind the part. Then the part lies completely in front of it, and one of its acts has to leave.',
        'So for each act you need to know the best part in front of it with one act missing. This can be carried along: either a part with a gap goes on with the next act, or the gap is opened right at the next act.',
        'For acts that stand in front of their part, walk through the evening once more from the back.',
      ],
      right: 'The act that comes in lies either behind the part or in front of it, and in the turned list one case becomes the other. In the first case all acts of the part have been passed when the walk reaches the new one, so `out` has seen this part with this gap. Nothing inside the part can be brought in by mistake, because `out` only holds parts that have ended.',
      use: 'When you know the best part with one act left out already. This is the same walk with one addition more.',
      views: { acts: { type: 'row', index: false, label: 'best part with a gap, and who could fill it' } },
      *steps({ acts }) {
        const n = acts.length, ends = []
        for (const back of [false, true]) {
          const row = back ? flip(acts) : acts, at = seat(n, back)
          let best = -Infinity, run = { sum: 0, from: 0 }, gap = { sum: -Infinity }, out = { sum: -Infinity }
          yield { at: 'begin', say: back ? 'Now from the back to the front, for acts that stand in front of their part.' : 'Walk from the front to the back. No part has a gap yet.', vars: {}, acts: { cells: acts, span: {}, tone: {} } }
          for (let k = 0; k < n; k++) {
            const x = row[k], was = out, before = best
            if (out.sum + x > best) best = out.sum + x
            const filled = best > before
            gap = gap.sum + x > run.sum ? { ...gap, sum: gap.sum + x, to: k } : { sum: run.sum, from: run.from, to: k, hole: k }
            if (gap.sum > out.sum) out = gap
            run = { sum: run.sum + x, from: run.from }
            const alone = run.sum > best
            if (alone) best = run.sum
            if (run.sum < 0) run = { sum: 0, from: k + 1 }
            const inside = was.hole === undefined ? [] : between(at(was.from), at(was.to)).filter((i) => i !== at(was.hole))
            yield {
              at: ['come', ...(filled ? ['fill'] : []), 'gap', ...(alone ? ['whole'] : []), 'next'],
              say: was.hole === undefined ? `${t(x)} comes first. There is no part with a gap before it that it could fill.` : `${t(x)} in place of ${t(row[was.hole])}: ${plus(was.sum, x)} = ${t(was.sum + x)}.${alone ? ` Without an exchange it is ${t(best)}, the best so far.` : filled ? ' That is the best so far.' : ` The best stays ${t(best)}.`}`,
              vars: { best, out: out.sum }, acts: { cells: acts, span: was.hole === undefined ? {} : { part: part(at(was.from), at(was.to)) }, tone: { kept: inside, bad: was.hole === undefined ? [] : [at(was.hole)], now: [at(k)] } },
            }
          }
          ends.push(best)
        }
        const best = Math.max(...ends)
        yield { at: 'end', say: `From the front it was ${t(ends[0])}, from the back ${t(ends[1])}. The larger one counts.`, vars: { best }, acts: { cells: acts, span: {}, tone: {} } }
        return best
      },
      code: {
        python: `
def best_after_swap(acts):
    return max(one_way(acts), one_way(acts[::-1]))      #@ end

def one_way(acts):
    none = float('-inf')                                #@ begin
    best = out = gap = none                             #@ begin
    run = 0                                             #@ begin
    for x in acts:
        if out + x > best:                              #@ come
            best = out + x                              #@ fill
        gap = max(gap + x, run)                         #@ gap
        out = max(out, gap)                             #@ gap
        run += x                                        #@ gap
        if run > best:                                  #@ gap
            best = run                                  #@ whole
        run = max(run, 0)                               #@ next
    return best
`,
        js: `
function bestAfterSwap(acts) {
  return Math.max(oneWay(acts), oneWay([...acts].reverse())); //@ end
}

function oneWay(acts) {
  let best = -Infinity, out = -Infinity, gap = -Infinity;     //@ begin
  let run = 0;                                                //@ begin
  for (const x of acts) {
    if (out + x > best) best = out + x;                       //@ come fill
    gap = Math.max(gap + x, run);                             //@ gap
    out = Math.max(out, gap);                                 //@ gap
    run += x;                                                 //@ gap
    if (run > best) best = run;                               //@ gap whole
    run = Math.max(run, 0);                                   //@ next
  }
  return best;
}
`,
        java: `
class Solution {
  static long bestAfterSwap(int[] acts) {
    int n = acts.length;
    int[] turned = new int[n];
    for (int i = 0; i < n; i++) turned[i] = acts[n - 1 - i];
    return Math.max(oneWay(acts), oneWay(turned));            //@ end
  }

  static long oneWay(int[] acts) {
    long none = Long.MIN_VALUE / 2;                           //@ begin
    long best = none, out = none, gap = none, run = 0;        //@ begin
    for (int x : acts) {
      if (out + x > best) best = out + x;                     //@ come fill
      gap = Math.max(gap + x, run);                           //@ gap
      out = Math.max(out, gap);                               //@ gap
      run += x;                                               //@ gap
      if (run > best) best = run;                             //@ gap whole
      run = Math.max(run, 0);                                 //@ next
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long oneWay(const vector<int>& acts) {
  long long none = LLONG_MIN / 2;                             //@ begin
  long long best = none, out = none, gap = none, run = 0;     //@ begin
  for (int x : acts) {
    if (out + x > best) best = out + x;                       //@ come fill
    gap = max(gap + x, run);                                  //@ gap
    out = max(out, gap);                                      //@ gap
    run += x;                                                 //@ gap
    if (run > best) best = run;                               //@ gap whole
    run = max(run, 0LL);                                      //@ next
  }
  return best;
}

long long bestAfterSwap(const vector<int>& acts) {
  vector<int> turned(acts.rbegin(), acts.rend());
  return max(oneWay(acts), oneWay(turned));                   //@ end
}
`,
      },
    },
    {
      id: 'in-the-hand',
      name: 'Carry the best act in your hand',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks, and for each act a handful of comparisons. Only the turned list takes memory, and with an index that runs backwards even that goes away.',
      idea: [
        'Say that the act that comes in stands in front of the part. Walk from left to right and hold the best act so far in your hand, as if it had been taken off its place.',
        'Two sums go along. `hand` is the best part that ends here, with the act in the hand already added to it. `placed` is the best part that ends here and is finished with its exchange, or needs none.',
        'At each new act there are three ways for `placed`: go on with the part, put the act from the hand in place of the new one, or begin again with the new act alone. Then turn the evening round and do it once more.',
      ],
      right: 'A part with an exchange consists of three things in a row: the acts before the one that leaves, this one, and the acts after it. `hand` covers the first piece and has added the new act, which stands in front of the part since `top` was taken before the part began. At the act that leaves, `hand` becomes `placed`, and from there `placed` grows. Each choice keeps the better sum, and what comes later does not depend on how a sum came about.',
      use: 'The best choice. The same plan works for other changes that are allowed once: one sum for “still to do” and one for “done”.',
      views: { acts: { type: 'row', index: false, label: 'the act in the hand, and the part behind it' }, after: { type: 'row', index: false, label: 'placed: the part after its exchange' } },
      *steps({ acts }) {
        const n = acts.length, ends = []
        for (const back of [false, true]) {
          const row = back ? flip(acts) : acts, at = seat(n, back)
          let best = row[0], top = 0, hand = { sum: row[0], from: 1, j: 0 }, placed = { sum: row[0], from: 0, i: -1, j: -1 }
          const draw = (k) => ({
            acts: { cells: acts, span: hand.from <= k ? { part: part(at(hand.from), at(k)) } : {}, tone: { kept: hand.from <= k ? between(at(hand.from), at(k)) : [], now: [at(hand.j)] } },
            after: { cells: placed.j < 0 ? acts : swapped(acts, at(placed.i), at(placed.j)), span: { live: part(at(placed.from), at(k)) }, tone: { good: between(at(placed.from), at(k)) } },
          })
          yield { at: 'begin', say: back ? `Now from the back. The last act, ${t(row[0])}, goes into the hand.` : `From the front: the first act, ${t(row[0])}, goes into the hand. Alone it is also the first part.`, vars: { best, hand: hand.sum, placed: placed.sum }, ...draw(0) }
          for (let k = 1; k < n; k++) {
            const x = row[k], on = placed.sum + x, held = hand.sum, old = best
            let say
            if (held >= on && held >= x) { say = `Put ${t(row[hand.j])} from the hand in place of ${t(x)}: ${t(held)}.`; placed = { sum: held, from: hand.from <= k ? hand.from : k, i: k, j: hand.j } }
            else if (on >= x) { say = `The live part goes on: ${plus(placed.sum, x)} = ${t(on)}.`; placed = { ...placed, sum: on } }
            else { say = `A new part begins with ${t(x)}.`; placed = { sum: x, from: k, i: -1, j: -1 } }
            if (x > row[top]) top = k
            hand = hand.sum + x > row[top] ? { ...hand, sum: hand.sum + x } : { sum: row[top], from: k + 1, j: top }
            if (placed.sum > best) best = placed.sum
            yield { at: ['place', 'hand', ...(best > old ? ['best'] : [])], say: `${say}${best > old ? ' The best so far.' : ''} The hand with its part is worth ${t(hand.sum)}.`, vars: { best, hand: hand.sum, placed: placed.sum }, ...draw(k) }
          }
          ends.push(best)
        }
        const best = Math.max(...ends)
        yield { at: 'end', say: `From the front the best was ${t(ends[0])}, from the back ${t(ends[1])}. So the answer is ${t(best)}.`, vars: { best }, acts: { cells: acts, span: {}, tone: {} }, after: { cells: acts, span: {}, tone: {} } }
        return best
      },
      code: {
        python: `
def best_after_swap(acts):
    return max(one_way(acts), one_way(acts[::-1]))      #@ end

def one_way(acts):
    top = hand = placed = best = acts[0]                #@ begin
    for x in acts[1:]:
        placed = max(placed + x, hand, x)               #@ place
        top = max(top, x)                               #@ hand
        hand = max(hand + x, top)                       #@ hand
        if placed > best:                               #@ hand
            best = placed                               #@ best
    return best
`,
        js: `
function bestAfterSwap(acts) {
  return Math.max(oneWay(acts), oneWay([...acts].reverse())); //@ end
}

function oneWay(acts) {
  let top = acts[0], hand = top, placed = top, best = top;    //@ begin
  for (let i = 1; i < acts.length; i++) {
    const x = acts[i];                                        //@ place
    placed = Math.max(placed + x, hand, x);                   //@ place
    top = Math.max(top, x);                                   //@ hand
    hand = Math.max(hand + x, top);                           //@ hand
    if (placed > best) best = placed;                         //@ hand best
  }
  return best;
}
`,
        java: `
class Solution {
  static long bestAfterSwap(int[] acts) {
    int n = acts.length;
    int[] turned = new int[n];
    for (int i = 0; i < n; i++) turned[i] = acts[n - 1 - i];
    return Math.max(oneWay(acts), oneWay(turned));            //@ end
  }

  static long oneWay(int[] acts) {
    long top = acts[0], hand = top, placed = top, best = top; //@ begin
    for (int i = 1; i < acts.length; i++) {
      long x = acts[i];                                       //@ place
      placed = Math.max(placed + x, Math.max(hand, x));       //@ place
      top = Math.max(top, x);                                 //@ hand
      hand = Math.max(hand + x, top);                         //@ hand
      if (placed > best) best = placed;                       //@ hand best
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long oneWay(const vector<int>& acts) {
  long long top = acts[0], hand = top, placed = top, best = top; //@ begin
  for (size_t i = 1; i < acts.size(); i++) {
    long long x = acts[i];                                    //@ place
    placed = max({placed + x, hand, x});                      //@ place
    top = max(top, x);                                        //@ hand
    hand = max(hand + x, top);                                //@ hand
    if (placed > best) best = placed;                         //@ hand best
  }
  return best;
}

long long bestAfterSwap(const vector<int>& acts) {
  vector<int> turned(acts.rbegin(), acts.rend());
  return max(oneWay(acts), oneWay(turned));                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Improves the best part of the old order',
      js: `
function bestAfterSwap(acts) {
  let run = 0, from = 0, best = -Infinity, first = 0, last = 0;
  acts.forEach((x, i) => {
    if (run <= 0) { run = 0; from = i; }
    run += x;
    if (run > best) { best = run; first = from; last = i; }
  });
  const inside = acts.filter((_, i) => i >= first && i <= last), outside = acts.filter((_, i) => i < first || i > last);
  const low = inside.reduce((a, b) => Math.min(a, b)), top = outside.reduce((a, b) => Math.max(a, b), -Infinity);
  return Math.max(best, best - low + top);
}
`,
    },
    {
      name: 'Leaves the order as it is',
      js: `
function bestAfterSwap(acts) {
  let run = -Infinity, best = -Infinity;
  for (const x of acts) {
    run = Math.max(run + x, x);
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Brings in an act that is there already',
      js: `
function bestAfterSwap(acts) {
  const top = acts.reduce((a, b) => Math.max(a, b));
  let run = acts[0], changed = top, best = Math.max(run, changed);
  for (let i = 1; i < acts.length; i++) {
    const x = acts[i];
    changed = Math.max(changed + x, Math.max(run, 0) + top);
    run = Math.max(run + x, x);
    best = Math.max(best, run, changed);
  }
  return best;
}
`,
    },
    {
      name: 'Looks for the new act only behind the part',
      js: `
function bestAfterSwap(acts) {
  let best = -Infinity, run = 0, gap = -Infinity, out = -Infinity;
  for (const x of acts) {
    best = Math.max(best, out + x);
    gap = Math.max(gap + x, run);
    out = Math.max(out, gap);
    run += x;
    best = Math.max(best, run);
    run = Math.max(run, 0);
  }
  return best;
}
`,
    },
    {
      name: 'Exchanges in any case',
      js: `
function bestAfterSwap(acts) {
  const oneWay = (row) => {
    let top = row[0], hand = row[0], placed = -Infinity, best = -Infinity;
    for (let i = 1; i < row.length; i++) {
      placed = Math.max(placed + row[i], hand);
      top = Math.max(top, row[i]);
      hand = Math.max(hand + row[i], top);
      best = Math.max(best, placed);
    }
    return best;
  };
  return Math.max(oneWay(acts), oneWay([...acts].reverse()));
}
`,
    },
    {
      name: 'Starts with a best sum of 0',
      js: `
function bestAfterSwap(acts) {
  const oneWay = (row) => {
    let top = row[0], hand = row[0], placed = row[0], best = 0;
    for (let i = 1; i < row.length; i++) {
      best = Math.max(best, placed);
      placed = Math.max(placed + row[i], hand, row[i]);
      top = Math.max(top, row[i]);
      hand = Math.max(hand + row[i], top);
      best = Math.max(best, placed);
    }
    return best;
  };
  return Math.max(oneWay(acts), oneWay([...acts].reverse()));
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      why: 'Every sum of fewer than 2,148 acts fits into 32 bits, so only long evenings can show it.',
      js: `
function bestAfterSwap(acts) {
  const oneWay = (row) => {
    let top = row[0], hand = row[0], placed = row[0], best = row[0];
    for (let i = 1; i < row.length; i++) {
      placed = Math.max((placed + row[i]) | 0, hand, row[i]);
      top = Math.max(top, row[i]);
      hand = Math.max((hand + row[i]) | 0, top);
      best = Math.max(best, placed);
    }
    return best;
  };
  return Math.max(oneWay(acts), oneWay([...acts].reverse()));
}
`,
    },
  ],
  mistakes: [
    { title: 'Improving the best part', text: 'The part that is best in the old order need not be the best one after the exchange. Often a bad act in the middle has kept two good halves apart, and only its leaving makes the long part worth while.', wrong: 'Improves the best part of the old order', shows: { acts: [5, 5, 3, -8, -3, 7, -7] } },
    { title: 'Taking the best act of all', text: 'The act that comes in has to stand outside the part. If the best act of the evening is inside already, it cannot come in once more. Then the best one from outside counts, which may be much smaller.', wrong: 'Brings in an act that is there already', shows: { acts: [-3, 9, -2, 8, -3] } },
    { title: 'Walking in one direction only', text: 'A single walk from the left finds the new act on one side of the part only. The other side needs a second walk, or the same walk over the turned list.', wrong: 'Looks for the new act only behind the part', shows: { acts: [9, -4, -4, 5, -1, 6] } },
    { title: 'Demanding an exchange', text: 'With an act from outside some act has to stay outside. If the whole evening is the best part, that makes it worse. Going on without any exchange has to stay possible at every act.', wrong: 'Exchanges in any case', shows: { acts: [4, 7] } },
    { title: 'Starting at 0', text: 'When every act drives viewers away, all sums are below 0, and the channel has to show one act all the same. Start with the first act and not with 0.', wrong: 'Starts with a best sum of 0', shows: { acts: [-6, -2, -9] } },
  ],
  questions: [
    { q: 'Why is an exchange inside the part useless?', a: 'The sum does not ask for the order. If both acts belong to the part, the same numbers are added up in another order, and if both lie outside, no number of the part changes.' },
    { q: 'How do I find out which two acts to exchange?', a: 'Keep the places together with the sums: for the hand, where its act comes from and where the part begins, and for the placed part also where the act was put down. When a new best sum is found, note all of them.' },
    { q: 'What if the two acts have to be neighbours?', a: 'Then only an act right beside the part can come in, and the one that leaves is the act at this end of the part. So you need the best part that ends at a place, and for each place look one step further.' },
    { q: 'How would I allow two exchanges?', a: 'The order of events along the evening gets longer: two acts may come from the front, two from behind, or one from each side. You need a sum for every stage of this, and the best pair of acts in place of the best single one.' },
  ],
  related: ['best-stretch-after-turning-one-part-round', 'largest-stretch-with-one-left-out', 'largest-sum-of-a-stretch', 'best-day-to-buy-and-sell'],
}
