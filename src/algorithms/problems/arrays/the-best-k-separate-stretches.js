const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signedText = (x) => String(x).replace('-', '−')
const papers = (n) => (n === 1 ? '1 contract' : `${n} contracts`)
const days = (a, b) => (a === b ? `day ${a}` : `days ${a} to ${b}`)
const plus = (list) => list.map((x, i) => (i ? `${x < 0 ? '−' : '+'} ${Math.abs(x)}` : signedText(x))).join(' ')
const covered = (list) => list.flatMap(([a, b]) => range(a, b + 1))
// A frame for each contract. With more than four of them the colours have to do.
const spans = (list) => (list.length > 4 ? {} : Object.fromEntries(list.map((s, i) => [String.fromCharCode(65 + i), s])))

// The best plan when each contract costs `price`, among equals the one with the fewest contracts
const planAt = (gain, price) => {
  let best = { sum: 0, list: [] }, today = { sum: -Infinity, list: [] }
  const better = (a, b) => a.sum > b.sum || (a.sum === b.sum && a.list.length < b.list.length)
  gain.forEach((x, d) => {
    const start = { sum: best.sum - price, list: [...best.list, [d, d]] }
    today = better(start, today) ? start : { sum: today.sum, list: [...today.list.slice(0, -1), [today.list.at(-1)[0], d]] }
    today.sum += x
    if (better(today, best)) best = today
  })
  return best
}

// Used by two of the wrong answers, so that they are wrong in one place only
const byPrice = `
function planAt(gain, price) {
  let best = 0, signed = 0, today = -Infinity, running = 0;
  for (const x of gain) {
    if (best - price > today || (best - price === today && signed + 1 < running)) { today = best - price; running = signed + 1; }
    today += x;
    if (today > best || (today === best && running < signed)) { best = today; signed = running; }
  }
  return [best, signed];
}
function atMost(gain, contracts) {
  let low = 0, high = gain.reduce((t, x) => t + Math.max(0, x), 0);
  while (low < high) {
    const price = Math.floor((low + high) / 2);
    if (planAt(gain, price)[1] <= contracts) high = price; else low = price + 1;
  }
  return planAt(gain, low)[0] + low * contracts;
}`

export default {
  rank: 1018,
  title: 'The best k separate stretches',
  known: ['k maximum sum segments'],
  also: ['maximum sum of at most k non overlapping subarrays', 'k disjoint maximum subarrays'],
  level: 'very hard',
  sections: ['linked-lists', 'heaps'],
  parts: { arrays: 'best-subarray' },
  tags: ['greedy', 'heap', 'dynamic programming', 'binary search'],
  topics: ['arrays', 'heaps', 'linked-lists'],
  about: 'A kiosk earns on some days and loses on others. With at most k rental contracts, each for days in a row, how much can it bring?',

  task: [
    'There is a kiosk in the park that you can rent. `gain[d]` is what it would bring you on day `d`, counted from 0. On cold days the number is negative, because you pay more than you earn.',
    'A contract covers one day or several days in a row, and you take every day it covers, the cold ones too. The town signs at most `contracts` contracts with you, and no day may be in two of them.',
    'Return the largest total you can reach. You need not use all contracts. If no day pays, sign none and return 0.',
  ],
  call: {
    name: 'bestContracts',
    takes: {
      gain: { type: 'int[]', label: 'Gain on each day', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 9 },
      contracts: { type: 'int', label: 'Contracts at most', min: 1, max: 100000, most: 9 },
    },
    gives: 'long',
  },
  examples: [
    { in: { gain: [3, -1, 4, -7, 3, -5, 6, -2, 5], contracts: 2 }, out: 15, why: 'One contract for the first three days brings 3 − 1 + 4 = 6, one for the last three brings 6 − 2 + 5 = 9. The single 3 between them stays out.' },
    { in: { gain: [5, -2, 6], contracts: 2 }, out: 11, why: 'Two contracts for one day each. Whoever takes the best single stretch first, all three days for 9, has no use for the second.' },
    { in: { gain: [-4, -1, -3], contracts: 1 }, out: 0, why: 'Every day loses money, so you sign nothing.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'A table with a field for each day and each number of contracts would get billions of fields.' },
    { is: '1 to 100,000 contracts', so: 'There may be more contracts than you can use. The number of days with a gain already sets a limit.' },
    { is: 'A day brings −1,000,000 to 1,000,000', so: 'The total reaches 50 billion and more. Use 64-bit numbers.' },
  ],
  hints: [
    'If you had as many contracts as you like, which days would you take? How many contracts is that?',
    'You have one contract too many. There are two ways to save one: cover the loss between two contracts, or give one up. What does each of them cost?',
    'Saving the cheapest one first is right only if you can change your mind later. What has to stand in the row after a step, so that a later step can undo it?',
  ],
  asks: {
    views: { gain: { type: 'row', label: 'gain on each day' } },
    *steps({ gain }) {
      const draw = (say, list = [], tone = {}) => ({ say, gain: { cells: gain, span: spans(list), tone } })
      yield draw('Nine days with what the kiosk brings or costs. You may sign two contracts.')
      yield draw('The five days with a gain bring 21 together. But they lie apart and would need five contracts.', [], { good: [0, 2, 4, 6, 8] })
      yield draw('Two contracts for the best two days alone bring only 6 + 5 = 11.', [[6, 6], [8, 8]], { good: [6, 8] })
      yield draw('One contract can hold both and the loss between them: 6 − 2 + 5 = 9.', [[6, 8]], { good: [6, 8], bad: [7] })
      yield draw('The other one does the same with the first three days: 3 − 1 + 4 = 6. Return 9 + 6 = 15.', [[0, 2], [6, 8]], { good: [0, 2, 6, 8], bad: [1, 7] })
    },
  },
  hidden: [
    { name: 'One cold day', in: { gain: [-4], contracts: 1 }, breaks: 'Code that always signs something. Nothing is better than a loss of 4.', catches: ['Signs at least one'] },
    { name: 'More contracts than gains', in: { gain: [2, -1, 3], contracts: 5 }, breaks: 'Using up all contracts. There are only three days, and the cold one is best left alone.', catches: ['Signs every contract'] },
    { name: 'The best stretch has to be split', in: { gain: [4, 4, -3, 7, -9, 2], contracts: 3 }, breaks: 'Taking the best stretch, then the best of what is left. The first one swallows the loss of 3 for good.', catches: ['Takes the best stretch each time'] },
    { name: 'Cold days at both ends', in: { gain: [-1, 5, -3, 4, -1], contracts: 1 }, breaks: 'Treating the loss at the edge as a gap. There is nothing behind it, so covering it saves no contract.', catches: ['Covers the loss at the edge'] },
    { name: 'A small gain between large losses', in: { gain: [6, -5, 1, -5, 7], contracts: 2 }, breaks: 'Only covering losses. To give up the 1 is cheaper than to cover a 5.', catches: ['Only covers losses'] },
    { name: 'A second melt beside the first', in: { gain: [5, -1, 4, -2, 6, -9, 7], contracts: 1 }, breaks: 'Taking the 4 from the heap. It melted into a larger block before, so giving it up saves nothing.', catches: ['Uses blocks that are gone'] },
    { name: 'Losses at the edge, and a gone block', in: { gain: [-2, 9, -3, 2, -8, 8, -1, 5, -2], contracts: 1 }, breaks: 'Both at once: the loss of 2 outside is not a gap, and the 2 inside goes with the 3 beside it.', catches: ['Covers the loss at the edge', 'Uses blocks that are gone'] },
    { name: 'Days that bring nothing', in: { gain: [0, 4, 0, 4, -3, 2, 0], contracts: 1 }, breaks: 'Ending a contract at a day with 0. It costs nothing to cover it.' },
    { name: 'Largest size, warm and cold in turn', size: 100000, make: (r, n) => ({ gain: range(0, n).map((d) => (d % 2 ? -1000000 : 1000000)), contracts: n }), want: ({ gain }) => (gain.length / 2) * 1000000, breaks: 'A sum in 32 bits. All gains together are 50 billion, and there are contracts enough.', catches: ['table-of-contracts', 'Adds in 32 bits'] },
    { name: 'Largest size, small losses', size: 100000, make: (r, n) => ({ gain: range(0, n).map((d) => (d % 2 ? -1 : 1000000)), contracts: 1 }), want: ({ gain }) => (gain.length / 2) * 1000000 - (gain.length / 2 - 1), breaks: 'Choosing among the gains alone. One contract can cover all losses of 1 and keeps almost everything.', catches: ['Takes the largest gains', 'Adds in 32 bits'] },
    { name: 'Largest size, covering never pays', size: 100000, make: (r, n) => ({ gain: range(0, n).map((d) => (d % 2 ? -1000000 : 1)), contracts: n >> 2 }), want: ({ contracts }) => contracts, breaks: 'Joining contracts to get down to the allowed number. Here half of the gains have to be given up.', catches: ['table-of-contracts', 'Only covers losses'] },
    { name: 'Largest size, all blocks alike', size: 100000, make: (r, n) => ({ gain: range(0, n).map((d) => (d % 2 ? -1000000 : 1000000)), contracts: 1 }), want: () => 1000000, breaks: 'Walking step by step over the blocks that are gone to find a neighbour. One block can melt again and again here.' },
    { name: 'Largest size, in turn by chance', size: 100000, make: (r, n) => ({ gain: range(0, n).map((d) => (d % 2 ? -r.int(1, 1000000) : r.int(1, 1000000))), contracts: Math.floor(n * 0.4) }), breaks: 'A table of days and contracts. It would need 4 billion steps.', catches: ['table-of-contracts'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ gain: r.ints(n, -1000000, 1000000), contracts: Math.min(50, n) }), breaks: 'A heap that is out of order somewhere. Almost every block melts here, most of them many times, and one wrong choice shows in the total.', catches: ['Only covers losses', 'Takes the largest gains'] },
  ],
  random(r, n = r.int(1, 9)) {
    const turn = r.chance(0.6)
    return { gain: r.list(n, (d) => (turn ? (d % 2 ? -1 : 1) * r.int(1, 9) : r.int(-9, 9))), contracts: turn ? r.int(1, 2) : r.int(1, 3) }
  },
  worst: (n) => ({ gain: range(0, n).map((d) => (d % 2 ? -1 : 1) * ((d * 7919) % 1000000 + 1)), contracts: Math.max(1, n >> 2) }),

  approaches: [
    {
      id: 'table-of-contracts',
      name: 'Day by day, for each number of contracts',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'For each of the n days two numbers are brought up to date for every number of contracts up to k. With 40,000 contracts that makes 4 billion steps.',
      idea: [
        'Go through the days and keep two numbers for each j: `best[j]` is the largest total so far with at most j contracts. `today[j]` is the largest total when the last of the j contracts covers today.',
        'If today is covered, either the contract from yesterday goes on, or a new one begins after the best plan with j − 1 contracts. Take the better of the two and add the gain of the day. Then see whether `best[j]` rises.',
        'Go from the largest j down, so that `best[j − 1]` is still the value of yesterday. More contracts than days are of no use, so cut k down to n.',
      ],
      right: 'A plan either covers today or it does not. If it does, its last contract ran yesterday too or begins today, and what came before should be as good as possible in both cases. If it does not, the best total of yesterday still stands. So both numbers are right each day when they were right the day before.',
      use: 'With few contracts, say up to some hundred. Nothing is easier to write, and it also answers the question for every smaller number of contracts.',
      views: { gain: { type: 'row', label: 'gain on each day, counted from 0' }, table: { type: 'grid', look: 'table', label: 'totals with 1, 2 … contracts' } },
      *steps({ gain, contracts }) {
        const k = Math.min(contracts, gain.length), best = Array(k + 1).fill(0), today = Array(k + 1).fill(null)
        const table = (good = []) => ({ rows: [today.slice(1), best.slice(1)], left: ['today', 'best'], top: range(1, k + 1).map(String), tone: { good: good.map((j) => [1, j - 1]) } })
        yield { at: 'begin', say: 'Nothing is signed yet, so the best total is 0 for every number of contracts.', vars: { k }, gain: { cells: gain }, table: table() }
        for (let d = 0; d < gain.length; d++) {
          const rose = []
          for (let j = k; j > 0; j--) {
            today[j] = (today[j] === null ? best[j - 1] : Math.max(today[j], best[j - 1])) + gain[d]
            if (today[j] > best[j]) { best[j] = today[j]; rose.unshift(j) }
          }
          const some = today.slice(1, 4).map((x, i) => `${signedText(x)} with ${i + 1}`).join(', ')
          yield {
            at: 'day',
            say: `Day ${d} brings ${signedText(gain[d])}. With today covered the total is ${some}${k > 3 ? ' and so on' : ''}. ${rose.length ? `The best rises for ${rose.slice(0, 3).join(', ')}${rose.length > 3 ? ' …' : ''}.` : 'The best stays as it was.'}`,
            vars: { d, k }, gain: { cells: gain, at: { d }, tone: { now: [d], gone: range(d + 1, gain.length) } }, table: table(rose),
          }
        }
        yield { at: 'end', say: `All days are done. With at most ${papers(contracts)} the best total is ${best[k]}.`, vars: { k }, gain: { cells: gain }, table: table([k]) }
        return best[k]
      },
      code: {
        python: `
def best_contracts(gain, contracts):
    k = min(contracts, len(gain))                            #@ begin
    best = [0] * (k + 1)                                     #@ begin
    today = [-10 ** 18] * (k + 1)                            #@ begin
    for x in gain:
        for j in range(k, 0, -1):
            today[j] = max(today[j], best[j - 1]) + x        #@ day
            best[j] = max(best[j], today[j])                 #@ day
    return best[k]                                           #@ end
`,
        js: `
function bestContracts(gain, contracts) {
  const k = Math.min(contracts, gain.length);                //@ begin
  const best = new Float64Array(k + 1);                      //@ begin
  const today = new Float64Array(k + 1).fill(-Infinity);     //@ begin
  for (const x of gain) {
    for (let j = k; j > 0; j--) {
      today[j] = Math.max(today[j], best[j - 1]) + x;        //@ day
      best[j] = Math.max(best[j], today[j]);                 //@ day
    }
  }
  return best[k];                                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long bestContracts(int[] gain, int contracts) {
    int k = Math.min(contracts, gain.length);                //@ begin
    long[] best = new long[k + 1], today = new long[k + 1];  //@ begin
    Arrays.fill(today, -1000000000000000000L);               //@ begin
    for (int x : gain) {
      for (int j = k; j > 0; j--) {
        today[j] = Math.max(today[j], best[j - 1]) + x;      //@ day
        best[j] = Math.max(best[j], today[j]);               //@ day
      }
    }
    return best[k];                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestContracts(const vector<int>& gain, int contracts) {
  int k = min<int>(contracts, gain.size());                  //@ begin
  vector<long long> best(k + 1, 0);                          //@ begin
  vector<long long> today(k + 1, -1000000000000000000LL);    //@ begin
  for (int x : gain) {
    for (int j = k; j > 0; j--) {
      today[j] = max(today[j], best[j - 1]) + x;             //@ day
      best[j] = max(best[j], today[j]);                      //@ day
    }
  }
  return best[k];                                            //@ end
}
`,
      },
    },
    {
      id: 'price-for-a-contract',
      name: 'Put a price on each contract',
      time: 'O(n · log S)', space: 'O(1)',
      cost: 'S is the sum of all gains, at most 100 billion. Halving finds the price in 37 tries, and each try goes through the n days once with four numbers.',
      idea: [
        'Forget the limit and let every contract cost a fixed `price` instead. Then the best plan is easy to find: go through the days with the best total so far and the best total that covers today. No second index is needed.',
        'With a higher price you sign fewer contracts. So search the lowest whole price at which the best plan needs no more than k contracts. Among plans that are equally good, count the one with the fewest.',
        'The price was only a tool. Give it back at the end: the total after paying, plus k times the price. At price 0 nothing was paid, and the plan needs no more contracts than allowed.',
      ],
      right: 'Each further contract brings at most as much as the one before. To see it, lay the best plans with j − 1 and with j + 1 contracts side by side and count how often each has begun or ended a contract so far. At the end the second one leads by 4, and the lead changes by 1 at most, so at some point it is 2. Change over there, and you have two plans with j contracts and the same gain together. So the price found is what contract k + 1 would bring at most, and contract k is worth it. The plan with k contracts is then among the best at this price.',
      use: 'The thing to remember for every table with the line “exactly k” or “at most k” in which each further piece brings less and less. It needs no heap, and the code is short.',
      views: { gain: { type: 'row', label: 'gain on each day' }, tries: { type: 'grid', look: 'table', label: 'the best plan at each price' } },
      *steps({ gain, contracts }) {
        const rows = [], tries = (tone = {}) => ({ rows: rows.length ? rows.map((r) => [...r]) : [['', '', '']], top: ['price', 'signed', 'left'], tone })
        let low = 0, high = gain.reduce((t, x) => t + Math.max(0, x), 0)
        const row = (list, tone = {}) => ({ cells: gain, span: spans(list), tone: { good: covered(list), ...tone } })
        yield { at: 'begin', say: `All gains together are ${high}. At this price no contract pays, so the price we look for lies between 0 and ${high}.`, vars: { low, high }, gain: { cells: gain }, tries: tries() }
        while (low < high) {
          const price = (low + high) >> 1, plan = planAt(gain, price), few = plan.list.length <= contracts
          rows.push([price, plan.list.length, plan.sum])
          if (few) high = price; else low = price + 1
          yield {
            at: ['try', few ? 'few' : 'many'],
            say: `Each contract costs ${price}. ${plan.list.length ? `The best plan signs ${plan.list.length} and has ${plan.sum} left.` : 'Then it is best to sign none.'} ${few ? 'That is few enough, so try a lower price.' : `That is more than ${contracts}, so the price has to rise.`}`,
            vars: { price, low, high }, gain: row(plan.list), tries: tries({ [few ? 'good' : 'bad']: [[rows.length - 1, 1]] }),
          }
        }
        const plan = planAt(gain, low), total = plan.sum + low * contracts
        yield { at: 'end', say: low ? `The lowest price is ${low}. Give back what was paid: ${plan.sum} + ${contracts} · ${low} = ${total}.` : `Even for nothing the best plan signs only ${plan.list.length}. Its total is ${total}.`, vars: { low, high }, gain: row(plan.list), tries: tries() }
        return total
      },
      code: {
        python: `
def best_contracts(gain, contracts):
    def plan_at(price):
        best, signed = 0, 0
        today, running = -10 ** 18, 0
        for x in gain:
            start = best - price
            if start > today or start == today and signed + 1 < running:
                today, running = start, signed + 1
            today += x
            if today > best or today == best and running < signed:
                best, signed = today, running
        return best, signed

    low, high = 0, sum(x for x in gain if x > 0)             #@ begin
    while low < high:
        price = (low + high) // 2                            #@ try
        if plan_at(price)[1] <= contracts:                   #@ try
            high = price                                     #@ few
        else:
            low = price + 1                                  #@ many
    return plan_at(low)[0] + low * contracts                 #@ end
`,
        js: `
function bestContracts(gain, contracts) {
  function planAt(price) {
    let best = 0, signed = 0, today = -Infinity, running = 0;
    for (const x of gain) {
      const start = best - price;
      if (start > today || (start === today && signed + 1 < running)) {
        today = start;
        running = signed + 1;
      }
      today += x;
      if (today > best || (today === best && running < signed)) {
        best = today;
        signed = running;
      }
    }
    return [best, signed];
  }

  let low = 0, high = 0;                                     //@ begin
  for (const x of gain) if (x > 0) high += x;                //@ begin
  while (low < high) {
    const price = Math.floor((low + high) / 2);              //@ try
    if (planAt(price)[1] <= contracts) {                     //@ try
      high = price;                                          //@ few
    } else {
      low = price + 1;                                       //@ many
    }
  }
  return planAt(low)[0] + low * contracts;                   //@ end
}
`,
        java: `
class Solution {
  static long[] planAt(int[] gain, long price) {
    long best = 0, signed = 0, today = -1000000000000000000L, running = 0;
    for (int x : gain) {
      long start = best - price;
      if (start > today || (start == today && signed + 1 < running)) {
        today = start;
        running = signed + 1;
      }
      today += x;
      if (today > best || (today == best && running < signed)) {
        best = today;
        signed = running;
      }
    }
    return new long[] { best, signed };
  }

  static long bestContracts(int[] gain, int contracts) {
    long low = 0, high = 0;                                  //@ begin
    for (int x : gain) if (x > 0) high += x;                 //@ begin
    while (low < high) {
      long price = (low + high) / 2;                         //@ try
      if (planAt(gain, price)[1] <= contracts) {             //@ try
        high = price;                                        //@ few
      } else {
        low = price + 1;                                     //@ many
      }
    }
    return planAt(gain, low)[0] + low * contracts;           //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

pair<long long, int> planAt(const vector<int>& gain, long long price) {
  long long best = 0, today = -1000000000000000000LL;
  int signedUp = 0, running = 0;
  for (int x : gain) {
    long long start = best - price;
    if (start > today || (start == today && signedUp + 1 < running)) {
      today = start;
      running = signedUp + 1;
    }
    today += x;
    if (today > best || (today == best && running < signedUp)) {
      best = today;
      signedUp = running;
    }
  }
  return { best, signedUp };
}

long long bestContracts(const vector<int>& gain, int contracts) {
  long long low = 0, high = 0;                               //@ begin
  for (int x : gain) if (x > 0) high += x;                   //@ begin
  while (low < high) {
    long long price = (low + high) / 2;                      //@ try
    if (planAt(gain, price).second <= contracts) {           //@ try
      high = price;                                          //@ few
    } else {
      low = price + 1;                                       //@ many
    }
  }
  return planAt(gain, low).first + low * contracts;          //@ end
}
`,
      },
    },
    {
      id: 'give-up-the-cheapest',
      name: 'Take every gain, then give up the cheapest block',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'There are at most n blocks. Each step takes the cheapest one from a heap, puts one back and sets four links. Two blocks disappear with every step, so there are at most n / 2 of them.',
      idea: [
        'Put days with the same sign together into blocks. Gains and losses then stand in turn. With a contract for each gain the total is as large as it can ever be, only the contracts may be too many.',
        'To save one contract, either cover a loss between two gains or give up a gain. Both cost exactly the size of the block. So take the block that is nearest to 0, whatever its sign, and let it melt with both neighbours into one block with the sum of all three.',
        'This sum is what lets you change your mind. If 4 was given up between −7 and −5, the new block is −8. To cover it later costs 8: that takes the 4 back in and covers 7 and 5. A heap gives the cheapest block, and links to the left and right lead over the blocks that are gone.',
        'A loss at the edge cannot be covered. So put a loss at both ends that is larger than everything else. No special case is left then.',
      ],
      right: 'Each contract less means one more block treated against its sign, and never two neighbours, for that would save nothing. So the task is to pick p − k blocks, no two side by side, as cheaply as possible, where p is the number of gains. Look at the cheapest block x. If a best choice has neither x nor both its neighbours, exchange one picked neighbour, or any other picked block, for x: it gets no dearer. So either x is picked, or both neighbours are instead of it. The melted block stands for this exchange: its size is that of both neighbours minus that of x.',
      use: 'The quickest way here, and a pattern of its own: a greedy step that leaves something behind with which it can be undone.',
      views: { gain: { type: 'row', label: 'gain on each day from 0, green if signed' }, blocks: { type: 'row', label: 'blocks that are left', index: false } },
      *steps({ gain, contracts }) {
        // Blocks with their days. Losses at the edge belong to the walls and are not drawn.
        let list = []
        gain.forEach((x, d) => { const last = list.at(-1); if (last && last.sum > 0 === x > 0) { last.sum += x; last.b = d } else if (last || x > 0) list.push({ sum: x, a: d, b: d }) })
        if (list.length && list.at(-1).sum <= 0) list.pop()
        list.forEach((block, i) => { block.id = i })
        const heap = list.map((block) => ({ cost: Math.abs(block.sum), id: block.id, a: block.a, b: block.b }))
        let count = list.filter((x) => x.sum > 0).length, total = list.reduce((t, x) => t + Math.max(0, x.sum), 0)
        const show = (tone = {}, now = null) => {
          const signs = { good: [], bad: [] }, marked = Object.values(tone).flat()
          list.forEach((x, i) => { if (!marked.includes(i)) signs[x.sum > 0 ? 'good' : 'bad'].push(i) })
          const taken = list.filter((x) => x.sum > 0).map((x) => [x.a, x.b])
          return { gain: { cells: gain, tone: { ...(now ? { now: range(now.a, now.b + 1) } : {}), good: covered(taken).filter((d) => !now || d < now.a || d > now.b) }, span: spans(taken) }, blocks: { cells: list.length ? list.map((x) => x.sum) : [null], tone: { ...signs, ...tone } } }
        }
        yield { at: 'begin', say: count ? `A contract for each block with a gain: ${papers(count)} and a total of ${total}. ${count > contracts ? `Only ${contracts} ${contracts === 1 ? 'is' : 'are'} allowed.` : 'That is allowed.'}` : 'No day brings a gain. So there is nothing to sign.', vars: { count, total }, ...show() }
        while (count > contracts) {
          heap.sort((x, y) => x.cost - y.cost || x.id - y.id)
          const top = heap.shift(), i = list.findIndex((x) => x.id === top.id)
          if (i < 0) { yield { at: ['pop', 'skip'], say: `The cheapest in the heap is now the ${top.cost} of ${days(top.a, top.b)}. It is part of a larger block already, so skip it.`, vars: { count, total }, ...show({}, top) }; continue }
          const block = list[i], plusBlock = block.sum > 0, sides = [list[i - 1], list[i + 1]].filter(Boolean)
          yield { at: 'pop', say: `The cheapest block is the ${signedText(block.sum)} of ${days(block.a, block.b)}. ${plusBlock ? 'To give it up' : 'To cover this loss'} costs ${top.cost} and saves a contract.`, vars: { count, total }, ...show({ now: [i], pair: [i - 1, i + 1].filter((j) => list[j]) }, block) }
          total -= top.cost
          count--
          if (sides.length === 2) {
            const sum = sides[0].sum + block.sum + sides[1].sum, text = plus([sides[0].sum, block.sum, sides[1].sum])
            list.splice(i - 1, 3, { sum, a: sides[0].a, b: sides[1].b, id: block.id })
            heap.push({ cost: Math.abs(sum), id: block.id, a: sides[0].a, b: sides[1].b })
            yield { at: 'melt', say: `It melts with both neighbours: ${text} = ${signedText(sum)}. ${papers(count)[0].toUpperCase()}${papers(count).slice(1)} and a total of ${total} are left.`, vars: { count, total }, ...show({ kept: [i - 1] }) }
          } else {
            list.splice(Math.min(i, list.indexOf(sides[0])), 2)
            yield { at: 'melt', say: `It stood at the edge. So it melts with the large loss outside and with the ${signedText(sides[0].sum)}, and is gone. ${papers(count)} and a total of ${total} are left.`, vars: { count, total }, ...show() }
          }
        }
        yield { at: 'end', say: count ? `${count === contracts ? 'The number of contracts fits now' : 'There are contracts to spare'}. The best total is ${total}.` : 'The best total is 0.', vars: { count, total }, ...show() }
        return total
      },
      code: {
        python: `
import heapq

def best_contracts(gain, contracts):
    wall = 10 ** 15
    blocks = [-wall]
    for x in gain:
        if (x > 0) == (blocks[-1] > 0):
            blocks[-1] += x
        else:
            blocks.append(x)
    if blocks[-1] > 0:
        blocks.append(0)
    blocks[-1] -= wall

    m = len(blocks)
    before, after = list(range(-1, m - 1)), list(range(1, m + 1))
    gone = [False] * m
    heap = [(abs(x), i) for i, x in enumerate(blocks)]
    heapq.heapify(heap)
    count = sum(x > 0 for x in blocks)                       #@ begin
    total = sum(x for x in blocks if x > 0)                  #@ begin
    while count > contracts:
        cost, i = heapq.heappop(heap)                        #@ pop
        if gone[i]:
            continue                                         #@ skip
        total -= cost                                        #@ melt
        count -= 1                                           #@ melt
        a, b = before[i], after[i]
        blocks[i] += blocks[a] + blocks[b]                   #@ melt
        gone[a] = gone[b] = True                             #@ melt
        before[i], after[i] = before[a], after[b]
        if before[i] >= 0:
            after[before[i]] = i
        if after[i] < m:
            before[after[i]] = i
        heapq.heappush(heap, (abs(blocks[i]), i))            #@ melt
    return total                                             #@ end
`,
        js: `
function bestContracts(gain, contracts) {
  const WALL = 1e15, blocks = [-WALL];
  for (const x of gain) {
    if (x > 0 === blocks[blocks.length - 1] > 0) blocks[blocks.length - 1] += x;
    else blocks.push(x);
  }
  if (blocks[blocks.length - 1] > 0) blocks.push(0);
  blocks[blocks.length - 1] -= WALL;

  const m = blocks.length, heap = [], gone = new Uint8Array(m);
  const before = blocks.map((_, i) => i - 1), after = blocks.map((_, i) => i + 1);
  const cheaper = (i, j) => Math.abs(blocks[i]) < Math.abs(blocks[j]);

  function push(i) {
    let at = heap.push(i) - 1;
    while (at > 0 && cheaper(i, heap[(at - 1) >> 1])) {
      heap[at] = heap[(at - 1) >> 1];
      at = (at - 1) >> 1;
    }
    heap[at] = i;
  }

  function pop() {
    const top = heap[0], last = heap.pop(), size = heap.length;
    if (!size) return top;
    let at = 0;
    for (let kid = 1; kid < size; kid = 2 * at + 1) {
      if (kid + 1 < size && cheaper(heap[kid + 1], heap[kid])) kid++;
      if (!cheaper(heap[kid], last)) break;
      heap[at] = heap[kid];
      at = kid;
    }
    heap[at] = last;
    return top;
  }

  blocks.forEach((_, i) => push(i));
  let count = blocks.filter((x) => x > 0).length;            //@ begin
  let total = blocks.reduce((t, x) => t + Math.max(0, x), 0);  //@ begin
  while (count > contracts) {
    const i = pop();                                         //@ pop
    if (gone[i]) {
      continue;                                              //@ skip
    }
    total -= Math.abs(blocks[i]);                            //@ melt
    count--;                                                 //@ melt
    const a = before[i], b = after[i];
    blocks[i] += blocks[a] + blocks[b];                      //@ melt
    gone[a] = gone[b] = 1;                                   //@ melt
    before[i] = before[a];
    after[i] = after[b];
    if (before[i] >= 0) after[before[i]] = i;
    if (after[i] < m) before[after[i]] = i;
    push(i);                                                 //@ melt
  }
  return total;                                              //@ end
}
`,
        java: `
import java.util.PriorityQueue;

class Solution {
  static long bestContracts(int[] gain, int contracts) {
    long wall = 1000000000000000L;
    long[] blocks = new long[gain.length + 2];
    blocks[0] = -wall;
    int m = 1;
    for (int x : gain) {
      if (x > 0 == blocks[m - 1] > 0) blocks[m - 1] += x;
      else blocks[m++] = x;
    }
    if (blocks[m - 1] > 0) m++;
    blocks[m - 1] -= wall;

    int[] before = new int[m], after = new int[m];
    boolean[] gone = new boolean[m];
    PriorityQueue<Integer> heap = new PriorityQueue<>(
        (i, j) -> Long.compare(Math.abs(blocks[i]), Math.abs(blocks[j])));
    int count = 0;                                           //@ begin
    long total = 0;                                          //@ begin
    for (int i = 0; i < m; i++) {
      before[i] = i - 1;
      after[i] = i + 1;
      heap.add(i);
      if (blocks[i] > 0) {
        count++;                                             //@ begin
        total += blocks[i];                                  //@ begin
      }
    }
    while (count > contracts) {
      int i = heap.poll();                                   //@ pop
      if (gone[i]) {
        continue;                                            //@ skip
      }
      total -= Math.abs(blocks[i]);                          //@ melt
      count--;                                               //@ melt
      int a = before[i], b = after[i];
      blocks[i] += blocks[a] + blocks[b];                    //@ melt
      gone[a] = gone[b] = true;                              //@ melt
      before[i] = before[a];
      after[i] = after[b];
      if (before[i] >= 0) after[before[i]] = i;
      if (after[i] < m) before[after[i]] = i;
      heap.add(i);                                           //@ melt
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long bestContracts(const vector<int>& gain, int contracts) {
  const long long wall = 1000000000000000LL;
  vector<long long> blocks(1, -wall);
  for (int x : gain) {
    if ((x > 0) == (blocks.back() > 0)) blocks.back() += x;
    else blocks.push_back(x);
  }
  if (blocks.back() > 0) blocks.push_back(0);
  blocks.back() -= wall;

  int m = blocks.size();
  vector<int> before(m), after(m);
  vector<char> gone(m, 0);
  typedef pair<long long, int> Entry;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  int count = 0;                                             //@ begin
  long long total = 0;                                       //@ begin
  for (int i = 0; i < m; i++) {
    before[i] = i - 1;
    after[i] = i + 1;
    heap.push({ llabs(blocks[i]), i });
    if (blocks[i] > 0) {
      count++;                                               //@ begin
      total += blocks[i];                                    //@ begin
    }
  }
  while (count > contracts) {
    int i = heap.top().second;                               //@ pop
    heap.pop();                                              //@ pop
    if (gone[i]) {
      continue;                                              //@ skip
    }
    total -= llabs(blocks[i]);                               //@ melt
    count--;                                                 //@ melt
    int a = before[i], b = after[i];
    blocks[i] += blocks[a] + blocks[b];                      //@ melt
    gone[a] = gone[b] = 1;                                   //@ melt
    before[i] = before[a];
    after[i] = after[b];
    if (before[i] >= 0) after[before[i]] = i;
    if (after[i] < m) before[after[i]] = i;
    heap.push({ llabs(blocks[i]), i });                      //@ melt
  }
  return total;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the largest gains',
      js: `
function bestContracts(gain, contracts) {
  const runs = [];
  gain.forEach((x, d) => {
    if (x <= 0) return;
    if (d && gain[d - 1] > 0) runs[runs.length - 1] += x; else runs.push(x);
  });
  return runs.sort((a, b) => b - a).slice(0, contracts).reduce((t, x) => t + x, 0);
}
`,
    },
    {
      name: 'Only covers losses',
      js: `
function bestContracts(gain, contracts) {
  const gaps = [];
  let total = 0, runs = 0, gap = 0, warm = false;
  for (const x of gain) {
    if (x > 0) {
      if (!warm) { if (runs) gaps.push(gap); runs++; }
      total += x;
      gap = 0;
    } else gap -= x;
    warm = x > 0;
  }
  gaps.sort((a, b) => a - b);
  for (let i = 0; i < runs - contracts; i++) total -= gaps[i];
  return total;
}
`,
    },
    {
      name: 'Takes the best stretch each time',
      js: `
function bestContracts(gain, contracts) {
  const left = [...gain];
  let total = 0;
  for (let c = 0; c < contracts; c++) {
    let best = 0, from = 0, to = -1, sum = 0, start = 0;
    left.forEach((x, d) => {
      if (sum <= 0) { sum = 0; start = d; }
      sum += x;
      if (sum > best) { best = sum; from = start; to = d; }
    });
    if (!best) break;
    total += best;
    for (let d = from; d <= to; d++) left[d] = -Infinity;
  }
  return total;
}
`,
    },
    {
      name: 'Covers the loss at the edge',
      js: `
function bestContracts(gain, contracts) {
  let list = [], total = 0, count = 0;
  for (const x of gain) {
    if (list.length && x > 0 === list[list.length - 1] > 0) list[list.length - 1] += x; else list.push(x);
  }
  for (const x of list) if (x > 0) { total += x; count++; }
  while (count > contracts) {
    let i = 0;
    list.forEach((x, j) => { if (Math.abs(x) < Math.abs(list[i])) i = j; });
    total -= Math.abs(list[i]);
    count--;
    const from = Math.max(0, i - 1), part = list.slice(from, i + 2);
    list.splice(from, part.length, part.reduce((t, x) => t + x, 0));
  }
  return total;
}
`,
    },
    {
      name: 'Uses blocks that are gone',
      js: `
function bestContracts(gain, contracts) {
  const v = [-1e15];
  for (const x of gain) if (x > 0 === v[v.length - 1] > 0) v[v.length - 1] += x; else v.push(x);
  if (v[v.length - 1] > 0) v.push(0);
  v[v.length - 1] -= 1e15;
  const before = v.map((_, i) => i - 1), after = v.map((_, i) => i + 1);
  let total = v.reduce((t, x) => t + Math.max(0, x), 0), count = v.filter((x) => x > 0).length;
  while (count > contracts) {
    let i = 0;
    v.forEach((x, j) => { if (Math.abs(x) < Math.abs(v[i])) i = j; });
    total -= Math.abs(v[i]);
    count--;
    const a = before[i], b = after[i];
    v[i] += (v[a] || 0) + (v[b] || 0);
    if (a >= 0) before[i] = before[a];
    if (b < v.length) after[i] = after[b];
    if (before[i] >= 0) after[before[i]] = i;
    if (after[i] < v.length) before[after[i]] = i;
  }
  return total;
}
`,
    },
    {
      name: 'Signs every contract',
      js: `
function bestContracts(gain, contracts) {
  const best = Array(contracts + 1).fill(-1e15), today = Array(contracts + 1).fill(-1e15);
  best[0] = 0;
  for (const x of gain) {
    for (let j = contracts; j > 0; j--) {
      today[j] = Math.max(today[j], best[j - 1]) + x;
      best[j] = Math.max(best[j], today[j]);
    }
  }
  return best[contracts];
}
`,
    },
    {
      name: 'Signs at least one',
      js: `${byPrice}
function bestContracts(gain, contracts) {
  const top = gain.reduce((a, b) => Math.max(a, b));
  return top < 0 ? top : atMost(gain, contracts);
}
`,
    },
    {
      name: 'Adds in 32 bits',
      js: `${byPrice}
function bestContracts(gain, contracts) {
  return atMost(gain, contracts) | 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing among the gains alone', text: 'The k largest gains are not the best plan. A small loss between two gains is often worth covering, because one contract then holds both.', wrong: 'Takes the largest gains', shows: { gain: [3, -1, 4, -7, 3, -5, 6, -2, 5], contracts: 2 } },
    { title: 'Joining and never giving up', text: 'A contract is also saved when you leave out a gain. If the losses on both sides are larger than the gain itself, that is the cheaper way.', wrong: 'Only covers losses', shows: { gain: [6, -5, 1, -5, 7], contracts: 2 } },
    { title: 'Keeping the best stretch for good', text: 'The best single stretch may contain a loss that a second contract would avoid. A greedy way has to be able to split again what it took.', wrong: 'Takes the best stretch each time', shows: { gain: [5, -2, 6], contracts: 2 } },
    { title: 'A gap at the edge', text: 'A loss before the first gain or behind the last one lies between nothing. Covering it joins no two contracts, so it must not be among the blocks to choose from.', wrong: 'Covers the loss at the edge', shows: { gain: [-1, 5, -3, 4, -1], contracts: 1 } },
    { title: 'Entries of blocks that are gone', text: 'After a melt the two neighbours belong to a larger block, but their entries still lie in the heap. Whoever takes one of them pays too little and saves no contract. So mark them and skip them.', wrong: 'Uses blocks that are gone', shows: { gain: [5, -1, 4, -2, 6, -9, 7], contracts: 1 } },
    { title: 'Using up every contract', text: 'At most k means that fewer may be better. With more contracts than gains the rest stays unsigned, and with no gain at all you sign none.', wrong: 'Signs every contract', shows: { gain: [2, -1, 3], contracts: 5 } },
  ],
  questions: [
    { q: 'What if exactly k contracts have to be signed?', a: 'As long as there are at least k gains, nothing changes. With more contracts than that, first split blocks of several gains into single days, which costs nothing. After that take the days with the smallest loss, and the total falls.' },
    { q: 'How do I find out which days are covered?', a: 'Keep the first and the last day with every block and let a melted block take over the outer ones. At the end the blocks with a gain are the contracts.' },
    { q: 'Why may the heap hold blocks that are gone?', a: 'To take an entry out of the middle of a heap is laborious. It is easier to leave it there and to look at a mark when it comes up. Each step leaves two such entries behind, so the heap never gets larger than it was at first.' },
    { q: 'What if each contract has a fee of its own?', a: 'If it is the same for all, go on giving up blocks as long as the cheapest one costs less than the fee, even when the number of contracts already fits.' },
    { q: 'Why does the search for a price take whole numbers only?', a: 'All gains are whole numbers, so the amount that one contract more brings is a whole number too. The price where the number of contracts changes is one of these amounts.' },
  ],
  related: ['largest-sum-of-a-stretch', 'at-most-k-trades', 'best-stretch-after-turning-one-part-round'],
}
