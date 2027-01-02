const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const t = (x) => `${x}`.replace('-', '−')
const less = (a, b) => `${t(a)} − ${b < 0 ? `(${t(b)})` : b}`
const leadOf = (things) => things.toSorted((a, b) => b - a).reduce((lead, x, i) => lead + (i % 2 ? -x : x), 0)
const CELLAR = { type: 'row', label: 'things in the cellar', index: false }
const NAMES = ['Nora', 'Emil']

export default {
  rank: 23012,
  title: 'Take the largest in turns',
  also: ['card game for two', 'pick any card in turn', 'alternating sum of a sorted list', 'difference of the scores with best play'],
  level: 'easy',
  sections: ['sorting', 'greedy'],
  parts: { games: 'score-and-chance' },
  tags: ['game theory', 'sorting', 'greedy'],
  topics: ['sorting'],
  about: 'Two people clear out a cellar and choose one thing in turn. Some bring money, some cost money. By how much is the first one ahead?',

  task: [
    'Nora and Emil clear out a cellar. The list `worth` says for each thing what it brings when it is sold. An old fridge or a wet carpet costs money at the dump, so its number is negative.',
    'They take turns, and Nora begins. In a turn you choose **any** one of the things that are still there. Nobody may pass, and they go on until the cellar is empty. So the things that cost money have to be taken as well.',
    'Each of them wants to end up as far ahead of the other as possible, and both choose as well as they can. Return Nora’s lead: the sum of her things minus the sum of Emil’s. It can be negative.',
  ],
  call: {
    name: 'leadOfNora',
    takes: { worth: { type: 'int[]', label: 'Worth of each thing', min: -10000, max: 10000, least: 1, upTo: 200000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { worth: [3, 8, -2, 5] }, out: 8, why: 'Nora takes the 8, Emil the 5, Nora the 3, and the −2 is left for Emil. She has 11 and he has 3.' },
    { in: { worth: [6, -4, 6] }, out: -4, why: 'Each of them takes a 6. Then only the −4 is left, and it is Nora’s turn.' },
    { in: { worth: [-9, -1] }, out: 8, why: 'Nora takes the thing that costs 1, and Emil has to pay the 9. −1 − (−9) = 8.' },
  ],
  limits: [
    { is: '1 to 200,000 things', so: 'Nobody can try all orders in which they could be taken. Sorting so many numbers takes a few hundredths of a second.' },
    { is: 'Each one is worth between -10,000 and 10,000', so: 'The sums fit into 32 bits. Equal numbers are possible.' },
  ],
  hints: [
    'Suppose the best thing brings 8 and the next one 5. What happens if you take the 5 and leave the 8?',
    'If both always reach for the same kind of thing, in which order do they all leave the cellar?',
    'Write the numbers in that order. Which of them count for Nora’s lead, and which against it?',
  ],
  asks: {
    views: { things: CELLAR },
    *steps({ worth }) {
      const draw = (say, tone = {}) => ({ say, things: { cells: worth, tone } })
      yield draw('Four things are in the cellar. Three bring money, and one costs 2 to get rid of.')
      yield draw('Nora begins. She may take any of them, not only one at an end.', { now: [0, 1, 2, 3] })
      yield draw('Say she takes the 5. Then Emil would take the 8, Nora the 3, and Emil the rest: 8 against 6.', { good: [3, 0], pair: [1, 2] })
      yield draw('The −2 cannot stay there. If it is the last thing, whoever is to move has to take it.', { bad: [2] })
      yield draw('How far ahead is she if both choose as well as they can? Here it is 11 − 3 = 8.')
    },
  },
  hidden: [
    { name: 'One thing that costs money', in: { worth: [-7] }, breaks: 'Leaving it where it is. Nobody may pass, so Nora has to pay the 7.', catches: ['Leaves what costs money'] },
    { name: 'Two things', in: { worth: [2, 9] }, breaks: 'Dealing them out as they stand in the list, or the smallest one first. Nora takes the 9.', catches: ['Takes them as they stand in the list', 'Takes the smallest one first'] },
    { name: 'Nothing but costs', in: { worth: [-3, -8, -5, -1] }, breaks: 'Beginning with the largest amount without looking at the sign. Nora wants the −1 and not the −8.', catches: ['Goes by the amount without the sign', 'Leaves what costs money'] },
    { name: 'A large cost among small gains', in: { worth: [4, -9, 2, 1] }, breaks: 'Taking the −9 for a large number. It is the last thing anybody wants, and it is left for Emil.', catches: ['Goes by the amount without the sign'] },
    { name: 'Numbers of different length', in: { worth: [7, 30, 100, 25] }, breaks: 'Sorting the numbers as texts. Then 7 comes before 30, and 100 is the last one.', catches: ['Sorts the numbers as texts'] },
    { name: 'All the same', in: { worth: [5, 5, 5, 5, 5] }, breaks: 'Returning the sum of Nora’s things. She has 15, but her lead is only 5.', catches: ['Returns the sum of Nora'] },
    { name: 'Falling already', in: { worth: [9, 6, 6, 2, 0, -3] }, breaks: 'A sorting that turns a list around which is in the right order already.', catches: ['Takes the smallest one first'] },
    { name: 'Nine things', size: 9, make: (r, n) => ({ worth: r.ints(n, -60, 99) }), breaks: 'A rule that only works for two, three or four things. This one is small enough to try all orders.' },
    { name: 'Most things, rising', size: 200000, make: (r, n) => ({ worth: upTo(n).map((i) => -10000 + Math.floor((i * 20000) / n)) }), breaks: 'Searching through the whole list for the largest thing in each turn, or trying all orders.', catches: ['try-every-choice', 'Returns the sum of Nora'] },
    { name: 'Most things, two kinds only', size: 200000, make: (r, n) => ({ worth: upTo(n).map((i) => (i % 2 ? 10000 : -10000)) }), breaks: 'Dealing in the order of the list. Nora would get all the costs. In fact both get the same.', catches: ['try-every-choice', 'Takes them as they stand in the list'] },
    { name: 'Most things, by chance', size: 200000, make: 'random', breaks: 'Mistakes that need many numbers of both signs to show.', catches: ['try-every-choice', 'Goes by the amount without the sign', 'Sorts the numbers as texts'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ worth: r.ints(n, n > 9 ? -10000 : -12, n > 9 ? 10000 : 20) }),
  worst: (n) => ({ worth: upTo(n).map((i) => ((i * 7919) % 20001) - 10000) }),

  approaches: [
    {
      id: 'try-every-choice',
      name: 'Try every thing in every turn',
      time: 'O(n!)', space: 'O(n)',
      cost: 'With n things there are n choices, then n − 1, and so on: 24 orders for 4 things, 3.6 million for 10 and more than 10¹⁸ for 20.',
      idea: [
        'Ask for the lead of the one who moves now. Try each thing that is still there: take it, and take off the lead that the other one has in what is left.',
        'Keep the best result. If nothing is left, the lead is 0. This follows only the rules and assumes nothing about clever moves.',
      ],
      right: 'After a move the other one is in the same situation with one thing less, and his lead counts against yours. Every possible move is tried, and for the rest the best result is known because it was found in the same way. So no better plan can exist for either of them.',
      use: 'To check an idea for a game on very small inputs, before you trust it.',
      views: { things: CELLAR, leads: { type: 'row', label: 'Nora’s lead if she begins with this thing', index: false } },
      *steps({ worth }) {
        const n = worth.length, leads = Array(n).fill('')
        const draw = (at, say, vars = {}, tone = {}, marks = {}) => ({ at, say, vars, things: { cells: worth, tone }, leads: { cells: [...leads], tone: marks } })
        yield draw('none', 'The end is clear: with an empty cellar nobody is ahead any more. So the lead is 0 there.')
        let best = null
        for (const i of upTo(n)) {
          const rest = worth.filter((_, k) => k !== i), his = leadOf(rest), result = worth[i] - his, better = best === null || result > best
          if (better) best = result
          leads[i] = t(result)
          yield draw(['try', ...(better ? ['best'] : [])], `Nora takes the ${t(worth[i])}. ${n > 1 ? `With the rest Emil can get a lead of ${t(his)}` : 'Nothing is left for Emil'}, so hers is ${less(worth[i], his)} = ${t(result)}.`, { best }, { now: [i] }, { [better ? 'good' : 'now']: [i] })
        }
        const gone = []
        for (const turn of upTo(n)) {
          const left = upTo(n).filter((k) => !gone.includes(k)), i = left.reduce((a, b) => (worth[b] > worth[a] ? b : a)), who = turn % 2
          if (n > 1) yield draw('try', `${turn ? '' : 'A game in which both choose well: '}${NAMES[who]} takes the ${t(worth[i])}${turn === n - 1 ? ', because nothing else is left' : ''}.`, { best }, { gone: [...gone], [who ? 'pair' : 'good']: [i] })
          gone.push(i)
        }
        yield draw('end', `The best first choice gives Nora a lead of ${t(best)}. Return ${t(best)}.`, { best }, { good: gone.filter((_, k) => k % 2 === 0), pair: gone.filter((_, k) => k % 2) })
        return best
      },
      code: {
        python: `
def lead_of_nora(worth):
    n = len(worth)
    taken = [False] * n

    def lead(left):
        if left == 0:
            return 0                                 #@ none
        best = None
        for i in range(n):
            if taken[i]:
                continue
            taken[i] = True                          #@ try
            result = worth[i] - lead(left - 1)       #@ try
            taken[i] = False                         #@ try
            if best is None or result > best:        #@ try
                best = result                        #@ best
        return best                                  #@ end

    return lead(n)                                   #@ end
`,
        js: `
function leadOfNora(worth) {
  const n = worth.length;
  const taken = Array(n).fill(false);

  function lead(left) {
    if (left === 0) return 0;                        //@ none
    let best = -Infinity;
    for (let i = 0; i < n; i++) {
      if (taken[i]) continue;
      taken[i] = true;                               //@ try
      const result = worth[i] - lead(left - 1);      //@ try
      taken[i] = false;                              //@ try
      if (result > best) best = result;              //@ try best
    }
    return best;                                     //@ end
  }

  return lead(n);                                    //@ end
}
`,
        java: `
class Solution {
  static int lead(int[] worth, boolean[] taken, int left) {
    if (left == 0) return 0;                         //@ none
    int best = Integer.MIN_VALUE;
    for (int i = 0; i < worth.length; i++) {
      if (taken[i]) continue;
      taken[i] = true;                               //@ try
      int result = worth[i] - lead(worth, taken, left - 1);   //@ try
      taken[i] = false;                              //@ try
      if (result > best) best = result;              //@ try best
    }
    return best;                                     //@ end
  }

  static int leadOfNora(int[] worth) {
    return lead(worth, new boolean[worth.length], worth.length);   //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int lead(const vector<int>& worth, vector<char>& taken, int left) {
  if (left == 0) return 0;                           //@ none
  int best = INT_MIN;
  for (int i = 0; i < (int)worth.size(); i++) {
    if (taken[i]) continue;
    taken[i] = 1;                                    //@ try
    int result = worth[i] - lead(worth, taken, left - 1);   //@ try
    taken[i] = 0;                                    //@ try
    if (result > best) best = result;                //@ try best
  }
  return best;                                       //@ end
}

int leadOfNora(const vector<int>& worth) {
  vector<char> taken(worth.size(), 0);
  return lead(worth, taken, worth.size());           //@ end
}
`,
      },
    },
    {
      id: 'sort-and-alternate',
      name: 'Sort, then add and take off in turns',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Almost all the work is the sorting. After it one walk over the list with n additions is enough.',
      idea: [
        'What is best for Nora is best for Emil too, because a thing brings both of them the same. So both always want the same one: the thing with the largest number.',
        'That fixes the order in which everything leaves the cellar: from the largest number down to the smallest. Sort the list like that.',
        'Nora gets the first, the third, the fifth. Her lead is the sum with changing signs: plus the first, minus the second, plus the third, and so on.',
      ],
      right: [
        'Say Nora has a good plan that begins with some other thing y, although x brings more. Then she can take x instead and go on with the same plan, acting as if the y that is still there were the x.',
        'If in the old plan she gets x later on, she has both of them either way. If Emil gets x in the old plan, he now gets only y, and she has x in place of y. So taking the largest thing is never worse than any other choice, and the same holds for Emil.',
      ],
      use: 'When everybody can choose freely and a thing is worth the same to both. As soon as things are worth more to one than to the other, it takes another order.',
      views: { things: CELLAR, sorted: { type: 'row', label: 'sorted, the largest first', index: false } },
      *steps({ worth }) {
        const sorted = worth.toSorted((a, b) => b - a), n = worth.length
        let lead = 0
        const given = (k) => ({ good: upTo(k).filter((i) => i % 2 === 0), pair: upTo(k).filter((i) => i % 2) })
        const draw = (at, say, cells, tone = {}, vars = {}) => ({ at, say, vars, things: { cells: worth }, sorted: { cells, tone } })
        yield draw('sort', n > 1 ? 'Both always want the thing that brings the most. So sort them, the largest first: this is the order in which they go.' : 'There is a single thing, so there is nothing to sort.', sorted)
        if (n > 1 && sorted[0] > sorted[1]) yield draw([], `Could Nora do better with the ${t(sorted[1])} first? Then Emil takes the ${t(sorted[0])}. That swaps the two things between them, and she only loses by it.`, sorted, { bad: [1], now: [0] })
        yield draw('begin', 'Before the first turn nobody is ahead.', sorted, {}, { lead })
        for (const [i, x] of sorted.entries()) {
          const was = lead
          lead += i % 2 ? -x : x
          yield draw(i % 2 ? 'emil' : 'nora', i % 2 ? `Emil takes the ${t(x)}. That counts against Nora: ${less(was, x)} = ${t(lead)}.` : `Nora takes the ${t(x)}${i ? `: ${t(was)} + ${x < 0 ? `(${t(x)})` : x} = ${t(lead)}` : ` and leads by ${t(lead)}`}.${i && i === n - 1 && x < 0 ? ' She has no choice.' : ''}`, sorted, given(i + 1), { lead })
        }
        yield draw('end', `The cellar is empty. Nora’s lead is ${t(lead)}.`, sorted, given(n), { lead })
        return lead
      },
      code: {
        python: `
def lead_of_nora(worth):
    things = sorted(worth, reverse=True)             #@ sort
    lead = 0                                         #@ begin
    for i, thing in enumerate(things):
        if i % 2 == 0:                               #@ nora emil
            lead += thing                            #@ nora
        else:
            lead -= thing                            #@ emil
    return lead                                      #@ end
`,
        js: `
function leadOfNora(worth) {
  const things = [...worth].sort((a, b) => b - a);   //@ sort
  let lead = 0;                                      //@ begin
  for (let i = 0; i < things.length; i++) {
    if (i % 2 === 0) lead += things[i];              //@ nora
    else lead -= things[i];                          //@ emil
  }
  return lead;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int leadOfNora(int[] worth) {
    int[] things = worth.clone();                    //@ sort
    Arrays.sort(things);                             //@ sort
    int n = things.length;
    int lead = 0;                                    //@ begin
    for (int i = 0; i < n; i++) {
      if (i % 2 == 0) lead += things[n - 1 - i];     //@ nora
      else lead -= things[n - 1 - i];                //@ emil
    }
    return lead;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

int leadOfNora(const vector<int>& worth) {
  vector<int> things = worth;                        //@ sort
  sort(things.begin(), things.end(), greater<int>());   //@ sort
  int lead = 0;                                      //@ begin
  for (int i = 0; i < (int)things.size(); i++) {
    if (i % 2 == 0) lead += things[i];               //@ nora
    else lead -= things[i];                          //@ emil
  }
  return lead;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes them as they stand in the list',
      js: `
function leadOfNora(worth) {
  let lead = 0;
  worth.forEach((x, i) => { lead += i % 2 === 0 ? x : -x; });
  return lead;
}
`,
    },
    {
      name: 'Takes the smallest one first',
      js: `
function leadOfNora(worth) {
  let lead = 0;
  [...worth].sort((a, b) => a - b).forEach((x, i) => { lead += i % 2 === 0 ? x : -x; });
  return lead;
}
`,
    },
    {
      name: 'Leaves what costs money',
      js: `
function leadOfNora(worth) {
  let lead = 0;
  const things = worth.filter((x) => x > 0).sort((a, b) => b - a);
  things.forEach((x, i) => { lead += i % 2 === 0 ? x : -x; });
  return lead;
}
`,
    },
    {
      name: 'Goes by the amount without the sign',
      js: `
function leadOfNora(worth) {
  let lead = 0;
  const things = [...worth].sort((a, b) => Math.abs(b) - Math.abs(a));
  things.forEach((x, i) => { lead += i % 2 === 0 ? x : -x; });
  return lead;
}
`,
    },
    {
      name: 'Sorts the numbers as texts',
      js: `
function leadOfNora(worth) {
  let lead = 0;
  const things = [...worth].sort().reverse();
  things.forEach((x, i) => { lead += i % 2 === 0 ? x : -x; });
  return lead;
}
`,
    },
    {
      name: 'Returns the sum of Nora',
      js: `
function leadOfNora(worth) {
  let sum = 0;
  const things = [...worth].sort((a, b) => b - a);
  for (let i = 0; i < things.length; i += 2) sum += things[i];
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first cost', text: 'It is tempting to say that nobody takes a thing that costs money. But passing is not allowed, and the costs are shared out like everything else. They can even decide who is ahead.', wrong: 'Leaves what costs money', shows: { worth: [-7] } },
    { title: 'Sorting numbers as texts', text: 'In JavaScript `sort()` without a function compares texts, and “7” comes after “30” there. Give it a function that compares two numbers.', wrong: 'Sorts the numbers as texts', shows: { worth: [7, 30, 100, 25] } },
    { title: 'Mixing up the sum and the lead', text: 'The question is how far Nora is ahead, so what Emil takes has to be taken off. Her own sum says nothing about that.', wrong: 'Returns the sum of Nora', shows: { worth: [5, 5, 5, 5, 5] } },
    { title: 'Saving the best for later', text: 'Somebody may think that leaving the largest thing lures the other one into a trap. Here there are no traps: nothing becomes free by taking something else, so a thing that is left is only a present.' },
  ],
  questions: [
    { q: 'How can Nora be behind although she begins?', a: 'With an odd number of things she also has the last turn. If the last thing costs a lot, that is a burden. In sample 2 both have a 6, and the −4 is hers.' },
    { q: 'How large can the lead become?', a: 'Not very large. With an even number of things it is never more than the distance between the largest and the smallest one, however many there are. With an odd number the last thing is added to that.' },
    { q: 'Does it go without sorting?', a: 'Yes, if the numbers lie in a small range. Count how often each of the 20,001 possible numbers occurs and walk from the largest to the smallest. Equal things in pairs cancel out.' },
    { q: 'Why does the same idea fail if only the ends may be taken?', a: 'Then taking a thing makes another one free, and that may help the other player. Here everything is free from the start, so a move cannot open anything.' },
  ],
  related: ['one-pile-two-tastes', 'when-both-take-the-larger-end', 'left-end-for-one-right-end-for-the-other', 'take-from-either-end'],
}
