const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const falling = (xs) => [...xs].sort((a, b) => b - a)
const MOST = 20000
// Entries of the heap are { loss, pick }: the places of the chosen amounts, in rising order
function add(heap, x) {
  let i = heap.push(x) - 1
  for (; i > 0 && heap[i].loss < heap[(i - 1) >> 1].loss; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid].loss < heap[first].loss) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
// All sets that are in the heap at some time while the first k answers are found
function setsInTurn(amounts, k) {
  const heap = [], all = [], put = (x) => { add(heap, x); all.push(x) }
  put({ loss: amounts[0], pick: [0] })
  for (let found = 1; found < k && heap.length; found++) {
    const { loss, pick } = takeTop(heap), i = pick.at(-1)
    if (i + 1 === amounts.length) continue
    put({ loss: loss + amounts[i + 1], pick: [...pick, i + 1] })
    put({ loss: loss - amounts[i] + amounts[i + 1], pick: [...pick.slice(0, -1), i + 1] })
  }
  return all
}
// The sums of all selections in rows of eight, the new ones behind the old ones
const blocks = (sums, tone = {}) => ({
  rows: range(0, Math.ceil(sums.length / 8)).map((r) => sums.slice(8 * r, 8 * r + 8)),
  tone: Object.fromEntries(Object.entries(tone).map(([t, at]) => [t, at.map((i) => [i >> 3, i % 8])])),
})
const plus = (a, b) => `${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`
// The wrong answers are the best way with one place changed
const listed = ({ amounts = 'gains.map(Math.abs).sort((a, b) => a - b)', all = 'if (gain > 0) best += gain;', first = 'if (losses.length > 0) add(losses[0], 0);', both = 'add(loss + losses[i + 1], i + 1);\n    add(loss - losses[i] + losses[i + 1], i + 1);', want = 'k', end = 'return sums;' }) => `
function bestSelections(gains, k) {
  const losses = ${amounts}, heap = [];
  let best = 0;
  for (const gain of gains) ${all}
  const sums = [best];
  ${first}
  while (sums.length < ${want} && heap.length > 0) {
    const [loss, i] = takeTop();
    sums.push(best - loss);
    if (i + 1 >= losses.length) continue;
    ${both}
  }
  ${end}

  function add(loss, last) {
    let i = heap.push(null) - 1;
    for (; i > 0 && heap[(i - 1) >> 1][0] > loss; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1];
    heap[i] = [loss, last];
  }
  function takeTop() {
    const top = heap[0], last = heap.pop();
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
      if (heap[child][0] >= last[0]) break;
      heap[i] = heap[child];
      i = child;
    }
    if (heap.length > 0) heap[i] = last;
    return top;
  }
}
`

export default {
  rank: 11017,
  title: 'The k largest sums of selections',
  also: ['k largest subset sums', 'k-sum of an array', 'k-th largest subsequence sum', 'list subsets in order of their sum', 'best-first search over subsets'],
  level: 'hard',
  sections: ['sorting', 'backtracking'],
  parts: { heaps: 'undo-and-combine' },
  tags: ['heap', 'sorting', 'combinations'],
  topics: ['heaps'],
  about: 'A band may accept any of its requests, some bring money and some cost it. What do the k best selections bring, out of all there are?',

  task: [
    'A brass band has requests for concerts this summer. `gains[i]` says how many euros request `i` brings to the till. It is negative when the journey costs more than the band is paid. The band may accept any selection of the requests, also all of them or none.',
    'A selection brings the sum of its gains, and no concert at all brings 0. Return what the `k` best selections bring, in falling order. Two selections are different as soon as one request is in only one of them, so the same sum can appear several times. `k` is never larger than the number of selections.',
  ],
  call: {
    name: 'bestSelections',
    takes: {
      gains: { type: 'int[]', label: 'What each request brings', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 6 },
      k: { type: 'int', label: 'How many selections', min: 1, max: MOST, most: 12 },
    },
    gives: 'long[]',
    valid: ({ gains, k }) => (k > 2 ** gains.length ? `With ${gains.length === 1 ? '1 request' : `${gains.length} requests`} there are only ${2 ** gains.length} selections.` : undefined),
  },
  examples: [
    { in: { gains: [7, -2, 12, -5, 3], k: 6 }, out: [22, 20, 19, 17, 17, 15], why: 'Best of all is 7 + 12 + 3 = 22. With the -2 it is 20, without the 3 it is 19. Both changes together make 17, and so does the 22 with the -5.' },
    { in: { gains: [-8, -1], k: 4 }, out: [0, -1, -8, -9], why: 'No request pays, so it is best to stay at home. There are only four selections, and all four are wanted.' },
    { in: { gains: [4, 4], k: 3 }, out: [8, 4, 4], why: 'Each of the two requests can be the one that is accepted. These are two selections with the same sum.' },
  ],
  limits: [
    { is: '1 to 200,000 requests', so: 'The number of selections has more than 60,000 digits. Only a few of them can ever be built.' },
    { is: '`k` from 1 to 20,000', so: 'Going through all requests once for each answer would be 4 billion steps.' },
    { is: 'Each gain between -1,000,000,000 and 1,000,000,000', so: 'A sum can reach 200,000,000,000,000, far more than 32 bits can hold.' },
  ],
  hints: [
    'The best selection is clear at once. Every other one differs from it in some requests. What does each difference cost?',
    'Leaving out a gain of 3 costs 3, and accepting a -3 costs 3 as well. So the sign does not matter any more. You look for the k smallest sums of these costs.',
    'Sort the costs. Give each selection of costs two followers that cost at least as much, so that every selection is the follower of exactly one other. Look at its most expensive cost for that.',
  ],
  asks: {
    views: { gains: { type: 'row', label: 'gain of each request', index: false }, sums: { type: 'row', label: 'best sums', index: false } },
    *steps({ gains }) {
      const draw = (say, pick, sums, tone = 'good') => ({ say, gains: { cells: gains, tone: { [tone]: pick, gone: range(0, gains.length).filter((i) => !pick.includes(i)) } }, sums: { cells: sums, tone: sums.length ? { now: [sums.length - 1] } : {} } })
      yield { say: 'Five requests. Each can be accepted or not, so there are 2 · 2 · 2 · 2 · 2 = 32 selections.', gains: { cells: gains }, sums: { cells: [] } }
      yield draw('Everything that pays, and nothing else: 7 + 12 + 3 = 22. No selection brings more.', [0, 2, 4], [22])
      yield draw('The second best takes the -2 as well: 7 - 2 + 12 + 3 = 20.', [0, 1, 2, 4], [22, 20])
      yield draw('Without the 3 it is 7 + 12 = 19.', [0, 2], [22, 20, 19])
      yield draw('With the -2 and without the 3: 7 - 2 + 12 = 17.', [0, 1, 2], [22, 20, 19, 17])
      yield draw('Another selection with the same sum: 7 + 12 - 5 + 3 = 17. It counts as well.', [0, 2, 3, 4], [22, 20, 19, 17, 17])
      yield { say: 'The sixth brings 15. The other 26 selections are not asked for.', gains: { cells: gains }, sums: { cells: [22, 20, 19, 17, 17, 15], tone: { good: range(0, 6) } } }
    },
  },
  hidden: [
    { name: 'One request', in: { gains: [5], k: 2 }, breaks: 'Believing that at least one request has to be accepted. No concert is a selection too, and it brings 0.', catches: ['Leaves out the empty selection'] },
    { name: 'Only the best one', in: { gains: [9, -4, 6], k: 1 }, breaks: 'Adding the -4 to the first sum, or listing a change that nobody asked for. The answer has one number.', catches: ['Begins with the sum of everything'] },
    { name: 'Nothing pays', in: { gains: [-4, -9, -2], k: 4 }, breaks: 'Beginning with the sum of all numbers. Here the best selection is the empty one.', catches: ['Begins with the sum of everything', 'Lists only what can be left out'] },
    { name: 'Two small changes, one large one', in: { gains: [50, 2, 3, 40], k: 5 }, breaks: 'Changing the best selection in one place only. Without 2 and 3 it still brings 90, much more than without the 40.', catches: ['Changes one request only'] },
    { name: 'Costs in any order', in: { gains: [30, 1, 20, 2], k: 6 }, breaks: 'Going through the costs without sorting them. Then 23 comes out long before 51.', catches: ['Does not sort the costs'] },
    { name: 'Twice the same gain', in: { gains: [6, 6], k: 4 }, breaks: 'Keeping each sum once. Two selections bring 6.', catches: ['Lists equal sums only once'] },
    { name: 'Every selection there is', in: { gains: [-3, 10, 4], k: 8 }, breaks: 'Reaching one selection in two ways, and then missing others. All eight have to come out once.', catches: ['Reaches some selections twice', 'Lists only what can be left out'] },
    { name: 'Minus by its amount', in: { gains: [-6, 2, -1], k: 5 }, breaks: 'Sorting the numbers with their sign. The -6 is the most expensive change here, not the cheapest.', catches: ['Does not sort the costs', 'Lists only what can be left out'] },
    { name: 'A concert for nothing', in: { gains: [0, 5], k: 4 }, breaks: 'Dropping a gain of 0. Accepting it or not are two selections, so every sum comes twice.', catches: ['Lists equal sums only once', 'Leaves out the empty selection'] },
    { name: 'More than 32 bits', in: { gains: [1000000000, 1000000000, -1000000000, 1000000000], k: 3 }, breaks: 'Adding up in 32 bits. The best selection brings 3 billion.', catches: ['Adds up in 32 bits'] },
    { name: 'Sixteen requests', size: 16, make: (r, n) => ({ gains: r.ints(n, -40, 40), k: Math.min(3000, 2 ** n) }), breaks: 'Small mistakes that show only after some hundred sums. Three different ways have to agree here.', catches: ['Changes one request only', 'Reaches some selections twice', 'Lists equal sums only once'] },
    { name: 'Middle size', size: 1500, make: (r, n) => ({ gains: r.ints(n, -2000, 2000), k: n }), breaks: 'Writing down every selection. 1,500 requests have more of them than the universe has atoms.', catches: ['every-selection', 'Changes one request only'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going through all requests and keeping the best 20,000 sums each time. That is 4 billion steps.', catches: ['every-selection', 'one-request-after-another', 'Adds up in 32 bits'] },
    { name: 'Largest size, all pay the most', size: 200000, make: (r, n) => ({ gains: Array(n).fill(1000000000), k: Math.min(MOST, n) }), want: ({ gains, k }) => range(0, k).map((i) => (gains.length - (i > 0 ? 1 : 0)) * 1000000000), breaks: 'Sums that do not fit into 32 bits. The best selection brings 200,000,000,000,000 euros.', catches: ['every-selection', 'one-request-after-another', 'Adds up in 32 bits'] },
    { name: 'Largest size, costs from 1 up', size: 200000, make: (r, n) => ({ gains: range(1, n + 1).map((x) => (x % 2 ? x : -x)), k: Math.min(MOST, n) }), breaks: 'Changing only a few requests at a time. The next best selections differ from the best one in many cheap ones.', catches: ['every-selection', 'one-request-after-another', 'Changes one request only'] },
  ],
  random(r, n) {
    if (n) return { gains: r.ints(n, -1000000000, 1000000000), k: Math.min(MOST, n) }
    const many = r.int(1, 6), high = r.pick([3, 9, 50])
    return { gains: r.ints(many, -high, high), k: r.int(1, Math.min(12, 2 ** many)) }
  },
  worst: (n) => ({ gains: range(1, n + 1).map((x) => (x % 2 ? x : -x)), k: Math.min(MOST, n) }),

  approaches: [
    {
      id: 'every-selection',
      name: 'Write down every selection',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Each request doubles the number of sums. With 20 requests there are a million, with 30 a billion, and then they still have to be sorted.',
      idea: [
        'Begin with the empty selection, its sum is 0. Then take the requests one after the other. Each selection so far exists twice from now on: once without the new request and once with it.',
        'After the last request all sums are in one list. Sort it from large to small and return the first `k`.',
      ],
      right: 'For each request there are exactly two choices, and the list holds both for every mix of earlier choices. So each selection stands in it once, with its sum. Sorting shows the k best.',
      use: 'To check other ways with up to 15 requests or so. Beyond 25 the memory runs out.',
      views: { gains: { type: 'row', label: 'gains', index: false }, sums: { type: 'grid', label: 'sums of all selections so far' } },
      *steps({ gains, k }) {
        let sums = [0]
        yield { at: 'begin', say: 'Without any request there is one selection, the empty one. It brings 0.', vars: {}, gains: { cells: gains }, sums: blocks(sums, { now: [0] }) }
        for (const [i, gain] of gains.entries()) {
          const old = sums.length
          sums = [...sums, ...sums.map((s) => s + gain)]
          yield { at: 'double', say: `${old === 1 ? 'The old sum stays' : `The ${old} old sums stay`}, and behind ${old === 1 ? 'it comes the same one' : 'them come the same ones'} with ${gain} added. That makes ${sums.length}.`, vars: {}, gains: { cells: gains, tone: { now: [i], gone: range(0, i) } }, sums: blocks(sums, { now: range(old, 2 * old) }) }
        }
        sums = falling(sums)
        yield { at: 'sort', say: `All ${sums.length} sums in falling order. Only the first ${k === 1 ? 'one is' : `${k} are`} wanted.`, vars: {}, gains: { cells: gains }, sums: blocks(sums, { good: range(0, k), gone: range(k, sums.length) }) }
        return sums.slice(0, k)
      },
      code: {
        python: `
def best_selections(gains, k):
    sums = [0]                                           #@ begin
    for gain in gains:                                   #@ double
        sums += [total + gain for total in sums]         #@ double
    sums.sort(reverse=True)                              #@ sort
    return sums[:k]                                      #@ sort
`,
        js: `
function bestSelections(gains, k) {
  let sums = [0];                                        //@ begin
  for (const gain of gains) {                            //@ double
    sums = sums.concat(sums.map((total) => total + gain));   //@ double
  }
  sums.sort((a, b) => b - a);                            //@ sort
  return sums.slice(0, k);                               //@ sort
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] bestSelections(int[] gains, int k) {
    long[] sums = {0};                                   //@ begin
    for (int gain : gains) {                             //@ double
      int old = sums.length;                             //@ double
      sums = Arrays.copyOf(sums, 2 * old);               //@ double
      for (int i = 0; i < old; i++) sums[old + i] = sums[i] + gain;   //@ double
    }
    Arrays.sort(sums);                                   //@ sort
    long[] best = new long[k];                           //@ sort
    for (int i = 0; i < k; i++) best[i] = sums[sums.length - 1 - i];   //@ sort
    return best;                                         //@ sort
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<long long> bestSelections(const vector<int>& gains, int k) {
  vector<long long> sums = {0};                          //@ begin
  for (int gain : gains) {                               //@ double
    size_t old = sums.size();                            //@ double
    for (size_t i = 0; i < old; i++) sums.push_back(sums[i] + gain);   //@ double
  }
  sort(sums.begin(), sums.end(), greater<long long>());  //@ sort
  sums.resize(k);                                        //@ sort
  return sums;                                           //@ sort
}
`,
      },
    },
    {
      id: 'one-request-after-another',
      name: 'Keep the k best after each request',
      time: 'O(n · k)', space: 'O(k)', growth: false,
      cost: 'For each of the n requests two lists with up to k sums are joined. With 200,000 requests and 20,000 sums that makes billions of steps.',
      idea: [
        'The list of all sums gets too long. But a sum that is not among the k best now will never be among them later: whatever is added to it is added to the better ones as well.',
        'So keep only the k best sums of the requests seen so far, in falling order. For the next request there are two such lists, without it and with it. Both are in order already, so walk through them side by side and always take the larger front value, until k are reached.',
      ],
      right: 'Say a selection of all requests is among the k best. Take its last request away. If k other selections of the earlier requests were better than what is left, each of them together with the last request would beat the whole. So what is left is among the k best before, and it was kept.',
      use: 'When there are few requests, or when the answer is needed after each new one.',
      views: { gains: { type: 'row', label: 'gains', index: false }, lists: { type: 'grid', label: 'sums without and with the new one' } },
      *steps({ gains, k }) {
        let sums = [0]
        yield { at: 'begin', say: 'Before the first request there is only the empty selection with 0.', vars: {}, gains: { cells: gains }, lists: { left: ['best'], rows: [[0]] } }
        for (const [i, gain] of gains.entries()) {
          const all = falling([...sums, ...sums.map((s) => s + gain)]), last = all.slice(0, k).at(-1)
          // Of equal sums at the limit the ones without the request are kept
          const kept = { 0: sums.filter((s) => s >= last).length }
          kept[1] = Math.min(k, all.length) - kept[0]
          yield { at: ['shift', 'join'], say: `Add ${gain} to each sum. ${all.length > k ? `The ${k === 1 ? 'best one' : `${k} best`} of both rows ${k === 1 ? 'stays' : 'stay'}.` : `Both rows stay, there are only ${all.length} sums so far.`}`, vars: {}, gains: { cells: gains, tone: { now: [i], gone: range(0, i) } }, lists: { left: ['without', 'with'], rows: [sums, sums.map((s) => s + gain)], tone: { good: [0, 1].flatMap((r) => range(0, kept[r]).map((c) => [r, c])), gone: [0, 1].flatMap((r) => range(kept[r], sums.length).map((c) => [r, c])) } } }
          sums = all.slice(0, k)
        }
        yield { at: 'end', say: 'All requests are in. These are the best sums of all selections.', vars: {}, gains: { cells: gains }, lists: { left: ['best'], rows: [sums], tone: { good: range(0, sums.length).map((c) => [0, c]) } } }
        return sums
      },
      code: {
        python: `
def best_selections(gains, k):
    sums = [0]                                           #@ begin
    for gain in gains:
        taken = [total + gain for total in sums]         #@ shift
        sums = sorted(sums + taken, reverse=True)[:k]    #@ join
    return sums                                          #@ end
`,
        js: `
function bestSelections(gains, k) {
  let sums = [0];                                        //@ begin
  for (const gain of gains) {
    const joined = [], size = Math.min(k, 2 * sums.length);   //@ shift
    let i = 0, j = 0;                                    //@ shift
    while (joined.length < size) {                       //@ join
      const old = j === sums.length || (i < sums.length && sums[i] >= sums[j] + gain);   //@ join
      joined.push(old ? sums[i++] : sums[j++] + gain);   //@ join
    }
    sums = joined;                                       //@ join
  }
  return sums;                                           //@ end
}
`,
        java: `
class Solution {
  static long[] bestSelections(int[] gains, int k) {
    long[] sums = {0};                                   //@ begin
    for (int gain : gains) {
      long[] joined = new long[Math.min(k, 2 * sums.length)];   //@ shift
      int i = 0, j = 0;                                  //@ shift
      for (int at = 0; at < joined.length; at++) {       //@ join
        boolean old = j == sums.length || (i < sums.length && sums[i] >= sums[j] + gain);   //@ join
        joined[at] = old ? sums[i++] : sums[j++] + gain;   //@ join
      }
      sums = joined;                                     //@ join
    }
    return sums;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> bestSelections(const vector<int>& gains, int k) {
  vector<long long> sums = {0};                          //@ begin
  for (int gain : gains) {
    vector<long long> joined(min<size_t>(k, 2 * sums.size()));   //@ shift
    size_t i = 0, j = 0;                                 //@ shift
    for (auto& total : joined) {                         //@ join
      bool old = j == sums.size() || (i < sums.size() && sums[i] >= sums[j] + gain);   //@ join
      total = old ? sums[i++] : sums[j++] + gain;        //@ join
    }
    sums = joined;                                       //@ join
  }
  return sums;                                           //@ end
}
`,
      },
    },
    {
      id: 'smallest-costs-first',
      name: 'Begin with the best and list the cheapest changes',
      time: 'O(n log n + k log k)', space: 'O(n + k)', growth: false,
      cost: 'The costs are sorted once. Then each of the k answers takes one entry off the heap and puts two in, with at most 20,000 entries inside.',
      idea: [
        'Accept everything that pays. Each other selection differs from this one in some requests, and each difference costs the **amount** of its number, whether a gain is left out or a loss is accepted. So look for the k cheapest sets of changes.',
        'Sort the amounts. A set of changes gets two followers, and both only look at the amount behind its last one. Either that one is **added**, or it takes the **place of the last one**.',
        'A heap holds the sets that may come next, the cheapest on top. Take it off, write down the best sum minus its cost, and put in its two followers.',
      ],
      right: 'Take any set of changes and look at its last amount. If the one just before it in the sorted list belongs to the set too, it was made by adding, else by moving on. So every set has exactly one way back to the start, and none is found twice or missed. Each follower costs at least as much as the set it comes from, because the amounts are sorted. So when a set is on top of the heap, nothing cheaper can still turn up.',
      use: 'Whenever the next best of very many combinations is wanted. You need a best one, a cheapest change, and a rule that reaches each combination in one way only.',
      views: { amounts: { type: 'row', label: 'what each change costs, sorted', index: false }, heap: { type: 'heap', label: 'sets of changes that may come next' }, sums: { type: 'row', label: 'sums', index: false } },
      *steps({ gains, k }) {
        const best = gains.filter((g) => g > 0).reduce((a, b) => a + b, 0), amounts = gains.map(Math.abs).sort((a, b) => a - b), sums = [best], heap = []
        const named = (pick) => pick.map((i) => amounts[i]).join('+')
        // There is room for 2+3+5 in a node, but not for 42+44+45. With such amounts the heap shows what the sets cost.
        const roomy = k < 8 && setsInTurn(amounts, k).every((x) => named(x.pick).length < 6), cells = () => heap.map((x) => (roomy ? named(x.pick) : x.loss))
        yield { at: 'best', say: `Everything that pays brings ${best}. Leaving out a gain or accepting a loss costs its amount.`, vars: { best }, amounts: { cells: amounts }, heap: { cells: [] }, sums: { cells: [...sums], tone: { now: [0] } } }
        add(heap, { loss: amounts[0], pick: [0] })
        yield { at: 'first', say: `The cheapest change costs ${amounts[0]}. It is the first set in the heap.`, vars: { best }, amounts: { cells: amounts, tone: { now: [0] } }, heap: { cells: cells(), tone: { now: [0] } }, sums: { cells: [...sums] } }
        while (sums.length < k) {
          const { loss, pick } = takeTop(heap), i = pick.at(-1), more = i + 1 < amounts.length
          sums.push(best - loss)
          const fresh = more ? [{ loss: loss + amounts[i + 1], pick: [...pick, i + 1] }, { loss: loss - amounts[i] + amounts[i + 1], pick: [...pick.slice(0, -1), i + 1] }] : []
          for (const x of fresh) add(heap, x)
          yield { at: ['take', ...(more ? ['more', 'move'] : [])], say: `The cheapest set is ${named(pick)}: ${best} - ${loss} = ${best - loss}. ${more ? `Its followers: add ${amounts[i + 1]}, or ${amounts[i + 1]} in place of ${amounts[i]}.` : 'Nothing stands behind its last amount, so it has no followers.'}`, vars: { best, cost: loss }, amounts: { cells: amounts, tone: { good: pick, now: more ? [i + 1] : [] } }, heap: { cells: cells(), tone: { now: fresh.map((x) => heap.indexOf(x)) } }, sums: { cells: [...sums], tone: { now: [sums.length - 1] } } }
        }
        yield { at: 'end', say: `${k === 1 ? 'One sum is' : `${k} sums are`} found. What is left in the heap costs as much or more.`, vars: { best }, amounts: { cells: amounts }, heap: { cells: cells() }, sums: { cells: [...sums], tone: { good: range(0, k) } } }
        return sums
      },
      code: {
        python: `
from heapq import heappop, heappush

def best_selections(gains, k):
    best = sum(gain for gain in gains if gain > 0)       #@ best
    costs = sorted(abs(gain) for gain in gains)          #@ best
    sums = [best]                                        #@ best
    heap = [(costs[0], 0)]                               #@ first
    while len(sums) < k:
        cost, i = heappop(heap)                          #@ take
        sums.append(best - cost)                         #@ take
        if i + 1 < len(costs):
            heappush(heap, (cost + costs[i + 1], i + 1))   #@ more
            heappush(heap, (cost - costs[i] + costs[i + 1], i + 1))   #@ move
    return sums                                          #@ end
`,
        js: `
function bestSelections(gains, k) {
  let best = 0;                                          //@ best
  for (const gain of gains) if (gain > 0) best += gain;  //@ best
  const costs = gains.map((gain) => Math.abs(gain)).sort((a, b) => a - b);   //@ best
  const sums = [best], heap = [];                        //@ best
  add(heap, [costs[0], 0]);                              //@ first
  while (sums.length < k) {
    const [cost, i] = takeTop(heap);                     //@ take
    sums.push(best - cost);                              //@ take
    if (i + 1 < costs.length) {
      add(heap, [cost + costs[i + 1], i + 1]);           //@ more
      add(heap, [cost - costs[i] + costs[i + 1], i + 1]);   //@ move
    }
  }
  return sums;                                           //@ end
}

function add(heap, set) {
  let i = heap.push(set) - 1;
  while (i > 0 && heap[(i - 1) >> 1][0] > set[0]) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = set;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (heap[child][0] >= last[0]) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] bestSelections(int[] gains, int k) {
    int n = gains.length;
    int[] costs = new int[n];                            //@ best
    long best = 0;                                       //@ best
    for (int i = 0; i < n; i++) {                        //@ best
      costs[i] = Math.abs(gains[i]);                     //@ best
      best += Math.max(gains[i], 0);                     //@ best
    }
    Arrays.sort(costs);                                  //@ best
    long[] sums = new long[k];                           //@ best
    sums[0] = best;                                      //@ best
    PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    heap.add(new long[] {costs[0], 0});                  //@ first
    for (int found = 1; found < k; found++) {
      long[] top = heap.poll();                          //@ take
      long cost = top[0];                                //@ take
      int i = (int) top[1];                              //@ take
      sums[found] = best - cost;                         //@ take
      if (i + 1 < n) {
        heap.add(new long[] {cost + costs[i + 1], i + 1});   //@ more
        heap.add(new long[] {cost - costs[i] + costs[i + 1], i + 1});   //@ move
      }
    }
    return sums;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<long long> bestSelections(const vector<int>& gains, int k) {
  using Set = pair<long long, int>;
  long long best = 0;                                    //@ best
  vector<int> costs;                                     //@ best
  for (int gain : gains) {                               //@ best
    best += max(gain, 0);                                //@ best
    costs.push_back(abs(gain));                          //@ best
  }
  sort(costs.begin(), costs.end());                      //@ best
  vector<long long> sums = {best};                       //@ best
  priority_queue<Set, vector<Set>, greater<Set>> heap;
  heap.push({costs[0], 0});                              //@ first
  while ((int)sums.size() < k) {
    auto [cost, i] = heap.top();                         //@ take
    heap.pop();                                          //@ take
    sums.push_back(best - cost);                         //@ take
    if (i + 1 < (int)costs.size()) {
      heap.push({cost + costs[i + 1], i + 1});           //@ more
      heap.push({cost - costs[i] + costs[i + 1], i + 1});   //@ move
    }
  }
  return sums;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Changes one request only',
      js: `
function bestSelections(gains, k) {
  let best = 0;
  for (const gain of gains) if (gain > 0) best += gain;
  const costs = gains.map((gain) => Math.abs(gain)).sort((a, b) => a - b);
  return [best, ...costs.slice(0, k - 1).map((cost) => best - cost)];
}
`,
    },
    { name: 'Lists equal sums only once', js: listed({ want: 'k', end: 'return sums;' }).replace('sums.push(best - loss);', 'if (sums[sums.length - 1] !== best - loss) sums.push(best - loss);') },
    { name: 'Reaches some selections twice', js: listed({ first: 'losses.slice(0, k).forEach((loss, i) => add(loss, i));' }) },
    { name: 'Lists only what can be left out', js: listed({ amounts: 'gains.filter((gain) => gain > 0).sort((a, b) => a - b)' }) },
    { name: 'Begins with the sum of everything', js: listed({ all: 'best += gain;' }) },
    { name: 'Does not sort the costs', js: listed({ amounts: 'gains.map(Math.abs)' }) },
    { name: 'Leaves out the empty selection', js: listed({ want: 'k + 1', end: 'if (sums.includes(0)) sums.splice(sums.indexOf(0), 1);\n  return sums.slice(0, k);' }) },
    { name: 'Adds up in 32 bits', js: listed({ end: 'return sums.map((total) => total | 0);' }) },
  ],
  mistakes: [
    { title: 'One change at a time', text: 'Sorting the costs and leaving out one after the other gives sums with a single change. Two cheap changes together are often better than one expensive change.', wrong: 'Changes one request only', shows: { gains: [50, 2, 3, 40], k: 5 } },
    { title: 'Reaching a set in two ways', text: 'If all single changes go into the heap at the start, and each of them may also move on, the second one is found twice. Put in only the first, the others follow from it.', wrong: 'Reaches some selections twice', shows: { gains: [4, 9, 1], k: 5 } },
    { title: 'Throwing out equal sums', text: 'Comparing with what came before removes doubles, but also real selections that happen to bring the same. Build the followers so that there is nothing to throw out.', wrong: 'Lists equal sums only once', shows: { gains: [6, 6], k: 4 } },
    { title: 'Forgetting the negative numbers', text: 'A request that costs money is not in the best selection, but it is in others. Accepting it is a change like leaving one out.', wrong: 'Lists only what can be left out', shows: { gains: [-3, 10, 4], k: 8 } },
  ],
  questions: [
    { q: 'How do I get the selections themselves and not only the sums?', a: 'Give each set in the heap a pointer to the set it came from, and remember whether its last amount was added or moved on. Following the pointers back tells which changes were made.' },
    { q: 'Do all n costs have to be sorted?', a: 'No. Only the k smallest can ever be used, because the last place moves on by one at a time. With a small k it is enough to pick those out first, and that saves most of the sorting.' },
    { q: 'How large does the heap get?', a: 'Each answer takes one set off and puts at most two in. So it grows by one at most for each answer, and with 20,000 answers it holds no more than 20,000 sets.' },
    { q: 'Is it the same trick as for the k smallest pair sums?', a: 'Yes, in another shape. There the followers lie in a table, one step right and one step down, and the rule against doubles is about rows. Here the followers are about the last change.' },
  ],
  related: ['the-k-cheapest-menus', 'k-smallest-pair-sums', 'sums-of-all-selections', 'many-sorted-lists-into-one'],
}
