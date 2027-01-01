const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const bottles = (n) => (n === 1 ? '1 bottle' : n ? `${n} bottles` : 'no bottle')
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const filled = (barrels, amount) => barrels.map((b) => Math.floor(b / amount))

// every barrel is a line, cut into bottles with a number each. What is left in it is grey
function cut(barrels, amount, k, tone = 'good') {
  if (!amount) return { bars: barrels.map((b) => [0, b, String(b)]), row: [...barrels.keys()], tone: {} }
  const bars = [], row = [], full = [], more = [], rest = []
  for (const [i, b] of barrels.entries()) {
    const count = Math.floor(b / amount)
    for (const j of range(0, count)) { const number = full.length + more.length + 1; (number <= k ? full : more).push(bars.length); bars.push([j * amount, (j + 1) * amount, String(number)]); row.push(i) }
    if (b > count * amount) { rest.push(bars.length); bars.push([count * amount, b, '']); row.push(i) }
  }
  return { bars, row, tone: { [tone]: full, kept: more, gone: rest } }
}

export default {
  rank: 8006,
  title: 'Fill k bottles equally from some barrels',
  known: ['binary search on the answer'],
  also: ['cut cables into k equal pieces', 'largest piece length for k pieces', 'share piles equally without merging them'],
  level: 'easy',
  sections: ['greedy'],
  parts: { 'binary-search': 'on-the-answer' },
  tags: ['binary search'],
  topics: ['searching'],
  about: 'Syrup from different farms must not be mixed. How much can go into each of k bottles if every one is filled from a single barrel?',

  task: [
    'In spring several farms tap their maple trees, and the syrup of each farm is in a barrel of its own. `barrels` lists how many decilitres are in each one.',
    'You want to fill `k` bottles as presents. All of them should get the same whole number of decilitres, and every bottle is filled from one barrel only, because the kinds must not be mixed. A barrel may fill several bottles or none, and what is left in it stays there.',
    'Return the largest amount per bottle for which that works. If there is not even one decilitre for each bottle, return 0.',
  ],
  call: {
    name: 'largestFill',
    takes: {
      barrels: { type: 'int[]', label: 'Decilitres in each barrel', min: 1, max: 10000, least: 1, upTo: 1000, most: 6 },
      k: { type: 'int', label: 'Number of bottles', min: 1, max: 10000000, most: 12 },
    },
    gives: 'int',
  },
  examples: [
    { in: { barrels: [11, 26, 7, 18], k: 6 }, out: 8, why: 'With 8 decilitres in each, the barrels fill 1, 3, 0 and 2 bottles, which makes six. With 9 they fill 1, 2, 0 and 2, and that is one too few.' },
    { in: { barrels: [14, 14], k: 3 }, out: 7, why: 'With 7 in each there would even be enough for four bottles. With 8 every barrel fills only one.' },
    { in: { barrels: [2, 3], k: 6 }, out: 0, why: 'There are five decilitres for six bottles.' },
  ],
  limits: [
    { is: '1 to 1,000 barrels with 1 to 10,000 decilitres each', so: 'Trying every amount takes 10 million divisions at most, which is still fine. Halving needs 14 tries instead of 10,000.' },
    { is: 'k from 1 to 10,000,000', so: 'There is no need to go through the bottles one by one. A division tells how many a barrel fills.' },
  ],
  hints: [
    'Take the amount as given: each bottle gets 8 decilitres. How many bottles does a barrel with 26 fill?',
    'Add that up over all barrels and you know whether 8 is possible. Now try amounts. Which one can you begin with, because more is never possible?',
    'If 8 is possible, you don’t have to try 7. If 9 is not possible, you don’t have to try 10. How many amounts can you leave out with one try in the middle?',
  ],
  asks: {
    views: { syrup: { type: 'intervals', label: 'one line for each barrel, in decilitres' } },
    *steps({ barrels, k }) {
      yield { say: 'Four barrels with 11, 26, 7 and 18 decilitres of syrup. They should fill six bottles equally.', vars: { k }, syrup: cut(barrels, 0, k) }
      yield { say: 'With 10 in each bottle: the first barrel fills one, the second two, the last one. That is four, not six.', vars: { k }, syrup: cut(barrels, 10, k, 'now') }
      yield { say: 'The rests of 1, 6, 7 and 8 would be enough for two more, but the kinds must not be mixed.', vars: { k }, syrup: { ...cut(barrels, 10, k, 'kept'), tone: { bad: cut(barrels, 10, k).tone.gone } } }
      yield { say: 'With 8 in each bottle there are six. The third barrel fills none, and that is allowed.', vars: { k }, syrup: cut(barrels, 8, k) }
      yield { say: 'With 9 it would be five again. So the answer is 8.', vars: { k }, syrup: cut(barrels, 9, k, 'bad') }
    },
  },
  hidden: [
    { name: 'One barrel, one bottle', in: { barrels: [9], k: 1 }, breaks: 'Leaving something in the barrel. The bottle may take all of it.' },
    { name: 'A barrel that is nearly empty', in: { barrels: [1, 30, 24], k: 4 }, breaks: 'Believing that no bottle can get more than the smallest barrel holds. This barrel can be left out.', catches: ['Never goes above the smallest barrel', 'Mixes the kinds'] },
    { name: 'Room for one bottle more', in: { barrels: [10, 10], k: 3 }, breaks: 'Looking for an amount that gives exactly three bottles. There is none: 6 gives two and 5 gives four.', catches: ['Wants exactly k bottles'] },
    { name: 'One barrel does it all', in: { barrels: [50, 3, 4], k: 5 }, breaks: 'Filling only one bottle from each barrel. Here all five come out of the first.', catches: ['Fills one bottle from each barrel', 'Never goes above the smallest barrel'] },
    { name: 'One decilitre is missing', in: { barrels: [3, 2, 4], k: 10 }, breaks: 'Beginning the search at 1 and never saying 0. Nine decilitres are not enough for ten bottles.', catches: ['Never says 0'] },
    { name: 'Just enough', in: { barrels: [3, 2, 4], k: 9 }, breaks: 'Stopping one too early. Every bottle gets exactly one decilitre, and nothing is left.' },
    { name: 'Nothing is left', in: { barrels: [12, 8], k: 5 }, breaks: 'A comparison that wants something to be left over. Both barrels get empty, and five bottles get 4 each.', catches: ['Fills one bottle from each barrel', 'Wants something left in the barrel'] },
    { name: 'Largest size, by chance', size: 1000, make: (r, n) => ({ barrels: r.ints(n, 1, 10000), k: r.int(2 * n, 20 * n) }), breaks: 'Dividing all the syrup by the number of bottles. A thousand rests add up to a lot, and none of them can be used.', catches: ['Mixes the kinds', 'Never goes above the smallest barrel'] },
    { name: 'Largest size, one more than barrels', size: 1000, make: 'worst', want: ({ barrels }) => Math.floor(barrels[0] / 2), breaks: 'Filling one from each and looking for the last one afterwards. All have to come down to half for it.', catches: ['Mixes the kinds', 'Fills one bottle from each barrel', 'Wants exactly k bottles'] },
    { name: 'A full barrel among 999 drops', size: 1000, make: (r, n) => ({ barrels: Array(n).fill(1).with(r.int(0, n - 1), 10000), k: 3 }), want: () => 3333, breaks: 'Counting the drops as well. Almost a thousand decilitres lie in barrels that fill no bottle.', catches: ['Mixes the kinds', 'Never goes above the smallest barrel', 'Fills one bottle from each barrel'] },
    { name: 'Largest size, more bottles than syrup', size: 1000, make: (r, n) => ({ barrels: r.ints(n, 1, 9000), k: 10000 * n }), want: () => 0, breaks: 'Taking for granted that there is an amount. Not even one decilitre for each bottle is there.', catches: ['Never says 0'] },
    { name: 'Ten million bottles', size: 1000, make: (r, n) => ({ barrels: Array(n).fill(10000), k: 10000 * n }), want: () => 1, breaks: 'Losing a single bottle somewhere. There are as many decilitres as bottles, so every one of them counts.', catches: ['Wants something left in the barrel'] },
  ],
  random: (r, n = r.int(1, 5)) => (n > 8 ? { barrels: r.ints(n, 1, 10000), k: r.int(1, 30 * n) } : { barrels: r.ints(n, 1, r.pick([6, 15, 30])), k: r.int(1, r.pick([4, 12])) }),
  worst: (n) => ({ barrels: Array(n).fill(10000), k: n + 1 }),

  approaches: [
    {
      id: 'from-the-top',
      name: 'Try one amount after the other, from the top',
      time: 'O(n · V)', space: 'O(1)',
      growth: false,
      cost: 'V is the amount you begin with, 10,000 at most. Each try takes one division per barrel, so a thousand barrels cost 10 million divisions in the worst case.',
      idea: [
        'For a given amount the question is quickly answered. A barrel with 26 decilitres fills three bottles of 8, as 26 divided by 8 is 3, and the rest stays in the barrel. Do that for every barrel and add up.',
        'Begin with an amount that cannot be beaten: all the syrup divided by the number of bottles. Go down by one decilitre until there are enough bottles.',
      ],
      right: 'No bottle can get more than its equal share of all the syrup, so nothing above the first amount has to be tried. From there on no amount is left out. The first one that gives enough bottles is therefore the largest that does.',
      use: 'When the amounts are small, as they are here. It also shows what has to be counted, and the quicker way counts just the same.',
      views: { syrup: { type: 'intervals', label: 'one line for each barrel, in decilitres' } },
      *steps({ barrels, k }) {
        let amount = Math.floor(sum(barrels) / k)
        yield { at: 'begin', say: `There are ${sum(barrels)} decilitres for ${bottles(k)}. ${amount ? `So no bottle can get more than ${amount}.` : 'That is less than one for each.'}`, vars: { k, amount }, syrup: cut(barrels, 0, k) }
        while (amount > 0) {
          const each = filled(barrels, amount), full = sum(each)
          if (full >= k) { yield { at: 'count', say: `Try ${amount}. The barrels fill ${and(each)}, together ${bottles(full)}. That is enough.`, vars: { k, amount }, syrup: cut(barrels, amount, k) }; break }
          yield { at: ['count', 'less'], say: `Try ${amount}. The barrels fill ${and(each)}, together ${full}. That is too few, so go on with ${amount - 1}.`, vars: { k, amount: amount - 1 }, syrup: cut(barrels, amount, k, 'bad') }
          amount--
        }
        yield { at: 'done', say: amount ? `Everything above ${amount} was too much. So ${amount} is the answer.` : 'Nobody gets anything, the answer is 0.', vars: { k, amount } }
        return amount
      },
      code: {
        python: `
def largest_fill(barrels, k):
    amount = sum(barrels) // k            #@ begin
    while amount > 0 and count_bottles(barrels, amount) < k:
        amount -= 1                       #@ less
    return amount                         #@ done

def count_bottles(barrels, amount):
    full = 0
    for barrel in barrels:
        full += barrel // amount          #@ count
    return full
`,
        js: `
function largestFill(barrels, k) {
  let total = 0;
  for (const barrel of barrels) total += barrel;
  let amount = Math.floor(total / k);     //@ begin
  while (amount > 0 && countBottles(barrels, amount) < k) amount--;   //@ less
  return amount;                          //@ done
}

function countBottles(barrels, amount) {
  let full = 0;
  for (const barrel of barrels) full += Math.floor(barrel / amount);   //@ count
  return full;
}
`,
        java: `
class Solution {
  static int largestFill(int[] barrels, int k) {
    int total = 0;
    for (int barrel : barrels) total += barrel;
    int amount = total / k;                 //@ begin
    while (amount > 0 && countBottles(barrels, amount) < k) amount--;   //@ less
    return amount;                          //@ done
  }

  static int countBottles(int[] barrels, int amount) {
    int full = 0;
    for (int barrel : barrels) full += barrel / amount;   //@ count
    return full;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countBottles(const vector<int>& barrels, int amount) {
  int full = 0;
  for (int barrel : barrels) full += barrel / amount;   //@ count
  return full;
}

int largestFill(const vector<int>& barrels, int k) {
  int total = 0;
  for (int barrel : barrels) total += barrel;
  int amount = total / k;                   //@ begin
  while (amount > 0 && countBottles(barrels, amount) < k) amount--;   //@ less
  return amount;                            //@ done
}
`,
      },
    },
    {
      id: 'halve-the-amounts',
      name: 'Try the amount in the middle and drop one half',
      time: 'O(n · log V)', space: 'O(1)',
      growth: false,
      cost: 'V is the largest amount that could be possible. Each try halves the amounts that are left, so 10,000 of them need 14 tries. A billion would need only 30.',
      idea: [
        'Counting the bottles for one amount stays as it is. But not every amount has to be tried: with smaller bottles no barrel ever fills fewer of them.',
        'So there is a border. Up to it every amount works, and above it none does. Try the amount in the middle of those that are still open. If it works, drop everything below it, otherwise drop it and everything above it.',
        'The amount 0 always works, so there is a good place to begin at the bottom. At the top stands the equal share of all the syrup.',
      ],
      right: 'Whoever can fill k bottles with 8 decilitres can fill them with 7 as well, by pouring in a little less. That is why one yes settles all smaller amounts, and one no settles all larger ones. `lo` always stands on an amount that works, and above `hi` nothing works. When they meet, this is the largest one.',
      use: 'When a yes for one value also answers for all smaller ones, and there are too many values to try each.',
      views: { amounts: { type: 'line', label: 'decilitres for each bottle' }, syrup: { type: 'intervals', label: 'one line for each barrel, in decilitres' } },
      *steps({ barrels, k }) {
        let lo = 0, hi = Math.floor(sum(barrels) / k)
        const top = Math.max(hi, 1), line = (more = {}) => ({ from: 0, to: top, points: [...new Set([lo, hi])], at: { lo, hi }, span: lo < hi ? { open: [lo, hi] } : {}, ...more })
        yield { at: 'begin', say: `${sum(barrels)} decilitres for ${bottles(k)}: ${hi ? `more than ${hi} for each is not possible. The answer lies between 0 and ${hi}.` : 'that is less than one for each.'}`, vars: { k, lo, hi }, amounts: line(), syrup: cut(barrels, 0, k) }
        while (lo < hi) {
          const amount = Math.floor((lo + hi + 1) / 2), each = filled(barrels, amount), full = sum(each), ok = full >= k, before = [lo, hi]
          yield { at: ['middle', 'count'], say: `Try ${amount}, in the middle. The barrels fill ${and(each)}, together ${bottles(full)}.`, vars: { k, lo, hi, amount }, amounts: line({ points: [...new Set([lo, amount, hi])], at: { amount }, tone: { now: [amount] } }), syrup: cut(barrels, amount, k, ok ? 'good' : 'bad') }
          if (ok) lo = amount; else hi = amount - 1
          yield { at: ok ? 'enough' : 'few', say: ok ? `That is enough for ${k}. Less would work too, but you want the most, so lo goes up to ${amount}.` : `That is too few. Larger bottles would be even fewer, so hi comes down to ${hi}.`, vars: { k, lo, hi, amount }, amounts: line({ points: [...new Set([...before, amount, lo, hi])], tone: { [ok ? 'good' : 'bad']: [amount], gone: before.filter((x) => x < lo || x > hi) } }) }
        }
        yield { at: 'done', say: lo ? `lo and hi have met. ${lo} works, and ${lo + 1} does not.` : 'lo and hi have met at 0: there is not enough for all.', vars: { k, lo, hi }, amounts: line({ tone: { good: [lo] } }), syrup: cut(barrels, lo, k) }
        return lo
      },
      code: {
        python: `
def largest_fill(barrels, k):
    lo, hi = 0, sum(barrels) // k         #@ begin
    while lo < hi:
        amount = (lo + hi + 1) // 2       #@ middle
        if count_bottles(barrels, amount) >= k:
            lo = amount                   #@ enough
        else:
            hi = amount - 1               #@ few
    return lo                             #@ done

def count_bottles(barrels, amount):
    full = 0
    for barrel in barrels:
        full += barrel // amount          #@ count
    return full
`,
        js: `
function largestFill(barrels, k) {
  let total = 0;
  for (const barrel of barrels) total += barrel;
  let lo = 0, hi = Math.floor(total / k);   //@ begin
  while (lo < hi) {
    const amount = Math.floor((lo + hi + 1) / 2);   //@ middle
    if (countBottles(barrels, amount) >= k) lo = amount;   //@ enough
    else hi = amount - 1;                   //@ few
  }
  return lo;                                //@ done
}

function countBottles(barrels, amount) {
  let full = 0;
  for (const barrel of barrels) full += Math.floor(barrel / amount);   //@ count
  return full;
}
`,
        java: `
class Solution {
  static int largestFill(int[] barrels, int k) {
    int total = 0;
    for (int barrel : barrels) total += barrel;
    int lo = 0, hi = total / k;             //@ begin
    while (lo < hi) {
      int amount = (lo + hi + 1) / 2;       //@ middle
      if (countBottles(barrels, amount) >= k) lo = amount;   //@ enough
      else hi = amount - 1;                 //@ few
    }
    return lo;                              //@ done
  }

  static int countBottles(int[] barrels, int amount) {
    int full = 0;
    for (int barrel : barrels) full += barrel / amount;   //@ count
    return full;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countBottles(const vector<int>& barrels, int amount) {
  int full = 0;
  for (int barrel : barrels) full += barrel / amount;   //@ count
  return full;
}

int largestFill(const vector<int>& barrels, int k) {
  int total = 0;
  for (int barrel : barrels) total += barrel;
  int lo = 0, hi = total / k;               //@ begin
  while (lo < hi) {
    int amount = (lo + hi + 1) / 2;         //@ middle
    if (countBottles(barrels, amount) >= k) lo = amount;   //@ enough
    else hi = amount - 1;                   //@ few
  }
  return lo;                                //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Mixes the kinds',
      js: `
function largestFill(barrels, k) {
  return Math.floor(barrels.reduce((a, b) => a + b, 0) / k);
}
`,
    },
    {
      name: 'Never goes above the smallest barrel',
      js: `
function largestFill(barrels, k) {
  let amount = barrels.reduce((a, b) => Math.min(a, b));
  while (amount > 0 && barrels.reduce((full, b) => full + Math.floor(b / amount), 0) < k) amount--;
  return amount;
}
`,
    },
    {
      name: 'Fills one bottle from each barrel',
      js: `
function largestFill(barrels, k) {
  return [...barrels].sort((a, b) => b - a)[k - 1] ?? 0;
}
`,
    },
    {
      name: 'Wants exactly k bottles',
      js: `
function largestFill(barrels, k) {
  let amount = Math.floor(barrels.reduce((a, b) => a + b, 0) / k);
  while (amount > 0 && barrels.reduce((full, b) => full + Math.floor(b / amount), 0) !== k) amount--;
  return amount;
}
`,
    },
    {
      name: 'Never says 0',
      js: `
function largestFill(barrels, k) {
  let lo = 1, hi = 10000;
  while (lo < hi) {
    const amount = Math.floor((lo + hi + 1) / 2);
    if (barrels.reduce((full, b) => full + Math.floor(b / amount), 0) >= k) lo = amount;
    else hi = amount - 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Wants something left in the barrel',
      js: `
function largestFill(barrels, k) {
  let amount = 10000;
  const count = (left) => { let full = 0; while (left > amount) { left -= amount; full++; } return full; };
  while (amount > 0 && barrels.reduce((full, b) => full + count(b), 0) < k) amount--;
  return amount;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing everything by k', text: 'That would be right if all the syrup were in one barrel. Each barrel keeps a rest that is too small for a bottle, and the rests cannot be put together.', wrong: 'Mixes the kinds', shows: { barrels: [11, 26, 7, 18], k: 6 } },
    { title: 'Stopping at the smallest barrel', text: 'It sounds as if every barrel had to fill at least one bottle. Nobody asks for that: a barrel with very little in it may stay shut.', wrong: 'Never goes above the smallest barrel', shows: { barrels: [2, 15, 17], k: 4 } },
    { title: 'Looking for exactly k', text: 'The number of bottles jumps when several barrels lose one at the same moment, so k itself may never come up. Ask for at least k.', wrong: 'Wants exactly k bottles', shows: { barrels: [14, 14], k: 3 } },
    { title: 'Beginning at 1', text: 'With `lo = 1` the search takes for granted that one decilitre works. If there are more bottles than decilitres, it returns 1 and nobody has checked it. Begin at 0, which works always.', wrong: 'Never says 0', shows: { barrels: [2, 3], k: 6 } },
    { title: 'Rounding the middle down', text: 'When `lo` moves to the middle itself and the middle is rounded down, two neighbours such as 7 and 8 give 7 again and again, and the loop never ends. Round up here: `(lo + hi + 1) / 2`.' },
  ],
  questions: [
    { q: 'Why is this a case for binary search, if nothing is sorted?', a: 'The barrels are not, but the answers are. Ask “is this amount possible?” for 0, 1, 2 and so on, and you get yes, yes, yes up to a border and no from there on. Halving needs nothing more than that.' },
    { q: 'Does it help to sort the barrels?', a: 'No. Every try adds up all barrels, and the sum does not depend on the order.' },
    { q: 'Can I divide by 0 by accident?', a: 'Not here. The middle is rounded up, so as long as lo is below hi it is at least 1. The amount 0 is never tried, because it is known to work.' },
    { q: 'What if the amount need not be a whole number?', a: 'Then the two ends never meet exactly. Halve until they are as close as you need, for example 50 times, and take the lower one.' },
  ],
  related: ['machines-that-make-k-pieces', 'split-a-list-so-the-largest-part-is-small', 'slowest-rate-that-finishes-in-time', 'bouquets-of-k-different-flowers', 'full-rows-from-n-pins'],
}
