const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const big = (n) => n.toLocaleString('en-US')
const some = (n, one) => `${big(n)} ${one}${n === 1 ? '' : 's'}`
const rising = (xs) => [...xs].sort((a, b) => a - b)

export default {
  rank: 550,
  title: 'Sums of all selections',
  known: ['subset sums'],
  also: ['subset sum list', 'all subset sums sorted', 'sum of every subset'],
  level: 'easy',
  tags: ['backtracking', 'recursion', 'bitmask', 'two pointers'],
  topics: ['dp-knapsack', 'divide-conquer'],
  about: 'List what every selection of a few numbers adds up to, from the smallest sum to the largest.',

  task: [
    'A waffle stand sells extras: cream, cherries, nuts and so on. `extras` holds their prices in coins. A guest takes any of them, each at most once: all, some or none.',
    'The till needs a list with the surcharge of each possible choice, sorted from the lowest to the highest. Two different choices can cost the same, and then the amount stands in the list twice. Return this list.',
  ],
  call: {
    name: 'surcharges',
    takes: { extras: { type: 'int[]', label: 'Prices of the extras', min: 1, max: 1000, least: 0, upTo: 14, most: 4 } },
    gives: 'int[]',
  },
  examples: [
    { in: { extras: [4, 1, 3] }, out: [0, 1, 3, 4, 4, 5, 7, 8], why: 'No extra costs 0. The amount 4 comes twice: once for the first extra alone, once for 1 + 3.' },
    { in: { extras: [10, 2] }, out: [0, 2, 10, 12], why: 'Two extras, each taken or not, make four choices.' },
    { in: { extras: [5, 5] }, out: [0, 5, 5, 10], why: 'Cream for 5 and cherries for 5 are different choices, so 5 stands there twice.' },
    { in: { extras: [] }, out: [0], why: 'Without extras there is still one choice: the plain waffle.' },
  ],
  limits: [
    { is: '0 to 14 extras', so: '14 extras give 16,384 amounts. As every amount has to be in the answer, no method can do with fewer steps.' },
    { is: 'Prices from 1 to 1,000 coins, equal ones allowed', met: ({ extras }) => extras.includes(1000) },
  ],
  hints: [
    'How many choices are there with one extra, with two, with three? What does one more extra do to the number of choices?',
    'Two guests take the same first two extras. How much of the adding could they share?',
    'You have the sorted list for two extras, and a third one is added to the menu. Which new amounts appear, and in which order are they already?',
  ],
  asks: {
    views: { extras: { type: 'row', label: 'prices of the extras', index: false }, list: { type: 'row', label: 'the list for the till', index: false } },
    *steps({ extras }) {
      const draw = (say, taken, cells, tone = {}, mark = 'now') => ({ say, extras: { cells: extras, tone: { [mark]: taken } }, list: { cells: [...cells, ...range(cells.length, 8).map(() => '')], tone } })
      yield draw('Three extras cost 4, 1 and 3 coins. A guest may take any of them.', [], [])
      yield draw('Taking nothing is a choice as well. It costs 0.', [], [0], { now: [0] })
      yield draw('The extras for 1 and 3 together cost 4.', [1, 2], [0, 4], { now: [1] })
      yield draw('The first extra alone costs 4, too. It is another choice, so 4 stands there a second time.', [0], [0, 4, 4], { now: [2] })
      yield draw('The same extra twice, 4 + 4, is not allowed. Each is there once.', [0], [0, 4, 4], {}, 'bad')
      yield draw('Eight choices, eight amounts, sorted: 0, 1, 3, 4, 4, 5, 7, 8.', [], [0, 1, 3, 4, 4, 5, 7, 8], { good: range(0, 8) })
    },
  },
  hidden: [
    { name: 'One extra', in: { extras: [7] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The dearest extras', in: { extras: [1000, 999] }, breaks: 'Code that sorts the sums like words.', catches: ['Hangs the second list on without merging', 'Sorts the sums like words'] },
    { name: 'All prices equal', in: { extras: [2, 2, 2, 2] }, breaks: 'Code that lists each amount only once.', catches: ['Lists each amount only once', 'Takes only extras that stand side by side', 'Hangs the second list on without merging'] },
    { name: 'Powers of two', in: { extras: [8, 4, 2, 1] }, breaks: 'Code that takes only extras that stand side by side.', catches: ['Takes only extras that stand side by side', 'Hangs the second list on without merging', 'Sorts the sums like words'] },
    { name: 'One is the sum of the others', in: { extras: [9, 3, 6] }, breaks: 'Code that hangs the second list on without merging.', catches: ['Lists each amount only once', 'Takes only extras that stand side by side', 'Hangs the second list on without merging', 'Sorts the sums like words'] },
    { name: 'One and two digits', in: { extras: [9, 20, 11] }, breaks: 'Code that lists each amount only once, or that takes only extras that stand side by side.', catches: ['Lists each amount only once', 'Takes only extras that stand side by side', 'Hangs the second list on without merging', 'Sorts the sums like words'] },
    { name: 'Seven extras', in: { extras: [30, 5, 12, 5, 41, 8, 100] }, breaks: 'Code that sorts the sums like words, or that hangs the second list on without merging.', catches: ['Lists each amount only once', 'Takes only extras that stand side by side', 'Hangs the second list on without merging', 'Sorts the sums like words'] },
    { name: 'Random, size 14', size: 14, make: 'random', breaks: 'Code that lists each amount only once, or that takes only extras that stand side by side.', catches: ['Lists each amount only once', 'Takes only extras that stand side by side', 'Hangs the second list on without merging', 'Sorts the sums like words'] },
  ],
  random: (r, n = r.int(0, 4)) => ({ extras: r.ints(n, 1, n > 4 ? 1000 : 12) }),

  approaches: [
    {
      id: 'each-from-the-start',
      name: 'Add up each selection from the start',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'n extras have 2ⁿ selections, and each one is added up from 0, with up to n additions. For 3 extras that are 12 additions, for 14 extras 114,688. Sorting the 2ⁿ sums costs about as much again.',
      idea: [
        'Count from 0 to 2ⁿ − 1 and write each number with n binary digits. Digit i, counted from the right, says whether extra i is taken: 1 is yes, 0 is no. So each number stands for one selection, and none is missed.',
        'For each number add up the prices that belong to its ones. At the end sort all sums.',
      ],
      right: 'Two different numbers differ in some digit, so they stand for different selections. There are 2ⁿ numbers and 2ⁿ selections, so each selection comes up exactly once, and with it its sum.',
      use: 'Short, without recursion, and quick enough for a dozen extras.',
      views: { extras: { type: 'row', label: 'extras, the coloured ones are taken', index: false }, sums: { type: 'row', label: 'sums', index: false } },
      *steps({ extras }) {
        const n = extras.length, sums = [], size = 1 << n
        let additions = 0
        const draw = (at, say, tone = {}, taken = []) => ({ at, say, vars: { additions }, extras: { cells: extras, tone: { now: taken } }, sums: { cells: [...sums, ...range(sums.length, size).map(() => '')], tone } })
        yield draw('choice', `${n} extras, so 2 · 2 · … = ${size} selections. We count them from 0 to ${size - 1}.`.replace('2 · 2 · …', n > 1 ? range(0, n).map(() => 2).join(' · ') : n ? '2' : '1').replace('1 extras', '1 extra').replace('1 selections', '1 selection'))
        for (let choice = 0; choice < size; choice++) {
          const taken = range(0, n).filter((i) => (choice >> i) & 1), sum = total(taken.map((i) => extras[i]))
          additions += taken.length
          sums.push(sum)
          yield draw(taken.length ? ['choice', 'add', 'write'] : ['choice', 'write'], taken.length ? `Selection ${choice}: ${taken.length > 1 ? `${taken.map((i) => extras[i]).join(' + ')} = ${sum}, added up from the start` : `only the ${sum}`}.`.replace(': only', ' takes only') : 'Selection 0 takes nothing. Its sum is 0.', { now: [choice] }, taken)
        }
        const sorted = rising(sums)
        sums.splice(0, size, ...sorted)
        yield draw('sort', `Sort the sums. ${some(additions, 'addition')} were needed for ${some(size, 'sum')}, many of them several times.`.replace('1 addition were', '1 addition was').replace(additions > size ? '' : ', many of them several times', ''), { good: range(0, size) })
        return sorted
      },
      code: {
        python: `
def surcharges(extras):
    sums = []
    for choice in range(1 << len(extras)):      #@ choice
        total = 0
        for i, price in enumerate(extras):
            if choice >> i & 1:
                total += price                  #@ add
        sums.append(total)                      #@ write
    return sorted(sums)                         #@ sort
`,
        js: `
function surcharges(extras) {
  const sums = [];
  for (let choice = 0; choice < 1 << extras.length; choice++) {   //@ choice
    let total = 0;
    for (let i = 0; i < extras.length; i++) {
      if (choice >> i & 1) total += extras[i];  //@ add
    }
    sums.push(total);                           //@ write
  }
  return sums.sort((a, b) => a - b);            //@ sort
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] surcharges(int[] extras) {
    int[] sums = new int[1 << extras.length];
    for (int choice = 0; choice < sums.length; choice++) {   //@ choice
      int total = 0;
      for (int i = 0; i < extras.length; i++) {
        if ((choice >> i & 1) == 1) total += extras[i];   //@ add
      }
      sums[choice] = total;                     //@ write
    }
    Arrays.sort(sums);                          //@ sort
    return sums;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> surcharges(const vector<int>& extras) {
  vector<int> sums;
  for (int choice = 0; choice < 1 << extras.size(); choice++) {   //@ choice
    int total = 0;
    for (size_t i = 0; i < extras.size(); i++) {
      if (choice >> i & 1) total += extras[i];  //@ add
    }
    sums.push_back(total);                      //@ write
  }
  sort(sums.begin(), sums.end());               //@ sort
  return sums;
}
`,
      },
    },
    {
      id: 'carry-the-sum',
      name: 'Leave or take, and carry the sum along',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'The tree of choices has 2ⁿ ends and as many forks, less one. At each fork one addition is made, so 7 for 3 extras and 16,383 for 14. What costs most now is sorting: 2ⁿ sums need about n · 2ⁿ comparisons.',
      idea: [
        'Go through the extras one by one. At each there are two ways on: leave it, and the sum stays, or take it, and the sum grows by its price. Behind the last extra write the sum down.',
        'All selections that begin the same way share the way down to their fork, and with it the additions made there. Back at a fork, the sum from before is still there, so nothing has to be added up anew.',
      ],
      right: 'Each way down the tree answers for every extra whether it is taken, and each row of answers is one way. The number in a circle is the sum of what was taken on the way to it: this holds at the top with 0, and each step adds just the price that was taken.',
      use: 'When something can be decided on the way, such as stopping above a limit. Here all sums are wanted, so no branch can be cut off.',
      views: { tree: { type: 'tree', label: 'left: leave, right: take' }, sums: { type: 'row', label: 'sums', index: false } },
      *steps({ extras }) {
        const n = extras.length, cells = [0], kids = [[null, null]], sums = [], way = [0], size = 1 << n
        let additions = 0
        const draw = (at, say, tone, rowTone = {}) => ({ at, say, vars: { additions }, tree: { cells: [...cells], kids: kids.map((k) => [...k]), tone }, sums: { cells: [...sums, ...range(sums.length, size).map(() => '')], tone: rowTone } })
        if (n) yield draw('begin', 'Nothing is decided yet, and the sum is 0.', { now: [0] })
        function* go(i, sum) {
          if (i === n) return
          for (const take of [0, 1]) {
            const from = way.at(-1), next = sum + take * extras[i], id = cells.push(next) - 1, end = i === n - 1
            kids.push([null, null]); kids[from][take] = id; way.push(id)
            additions += take
            if (end) sums.push(next)
            const say = `${take ? `Back at the ${sum}. Take the ${extras[i]}: ${sum} + ${extras[i]} = ${next}.` : `Leave the ${extras[i]} out, the sum stays ${sum}.`}${end ? ` No extra is left, so write ${next} down.` : ''}`
            yield draw([take ? 'take' : 'leave', ...(end ? ['write'] : [])], say, { now: [...way] }, end ? { now: [sums.length - 1] } : {})
            yield* go(i + 1, next)
            way.pop()
          }
        }
        yield* go(0, 0)
        if (!n) { sums.push(0); yield draw('write', 'There is no extra to decide on. Write down 0.', { now: [0] }, { now: [0] }) }
        const sorted = rising(sums)
        sums.splice(0, size, ...sorted)
        yield draw('sort', `Sort the sums. This time ${some(additions, 'addition')} ${additions === 1 ? 'was' : 'were'} enough for ${some(size, 'sum')}.`, { kept: range(0, cells.length) }, { good: range(0, size) })
        return sorted
      },
      code: {
        python: `
def surcharges(extras):
    sums = []

    def decide(i, total):
        if i == len(extras):
            sums.append(total)                  #@ write
            return
        decide(i + 1, total)                    #@ leave
        decide(i + 1, total + extras[i])        #@ take

    decide(0, 0)                                #@ begin
    return sorted(sums)                         #@ sort
`,
        js: `
function surcharges(extras) {
  const sums = [];

  function decide(i, total) {
    if (i === extras.length) {
      sums.push(total);                         //@ write
      return;
    }
    decide(i + 1, total);                       //@ leave
    decide(i + 1, total + extras[i]);           //@ take
  }

  decide(0, 0);                                 //@ begin
  return sums.sort((a, b) => a - b);            //@ sort
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sums;
  static int filled;

  static int[] surcharges(int[] extras) {
    sums = new int[1 << extras.length];
    filled = 0;
    decide(extras, 0, 0);                       //@ begin
    Arrays.sort(sums);                          //@ sort
    return sums;
  }

  static void decide(int[] extras, int i, int total) {
    if (i == extras.length) {
      sums[filled++] = total;                   //@ write
      return;
    }
    decide(extras, i + 1, total);               //@ leave
    decide(extras, i + 1, total + extras[i]);   //@ take
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void decide(const vector<int>& extras, size_t i, int total, vector<int>& sums) {
  if (i == extras.size()) {
    sums.push_back(total);                      //@ write
    return;
  }
  decide(extras, i + 1, total, sums);           //@ leave
  decide(extras, i + 1, total + extras[i], sums);   //@ take
}

vector<int> surcharges(const vector<int>& extras) {
  vector<int> sums;
  decide(extras, 0, 0, sums);                   //@ begin
  sort(sums.begin(), sums.end());               //@ sort
  return sums;
}
`,
      },
    },
    {
      id: 'double-and-merge',
      name: 'Double the list and merge both halves',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      cost: 'With each extra the list doubles, and merging looks at each number once: 2 + 4 + 8 + … + 2ⁿ steps, together less than twice the length of the answer. Nothing is ever sorted.',
      idea: [
        'Begin with the list for no extra at all: just 0. Now the first extra comes on the menu. Each old choice stays possible without it, and each is possible with it, for its price more.',
        'So there are two lists: the old one, and a copy in which every number is larger by the price. Both are sorted, because adding the same amount to all does not change their order.',
        'Merge them: compare the two front numbers and take the smaller one, until both lists are used up. The result is the sorted list for one extra more.',
      ],
      right: 'Every selection of the first i extras either leaves extra i out, and its sum stands in the old list, or takes it, and its sum stands in the copy. So nothing is missing and nothing is there too often. The merged list is sorted, because the smallest number left is always at the front of one of the two.',
      use: 'When the sums are needed in order. To see whether some of 40 numbers add up to a wanted sum, build such a list for each half of 20, then walk up in one and down in the other.',
      views: { old: { type: 'row', label: 'without the new extra', index: false }, copy: { type: 'row', label: 'with it', index: false }, merged: { type: 'row', label: 'both, merged', index: false } },
      *steps({ extras }) {
        let sums = [0], additions = 0
        const draw = (at, say, old, copy, merged, tones = [{}, {}, {}]) => ({ at, say, vars: { additions }, old: { cells: old, tone: tones[0] }, copy: { cells: copy, tone: tones[1] }, merged: { cells: merged, tone: tones[2] } })
        yield draw('begin', 'Without extras there is one choice, the plain waffle. Its surcharge is 0.', sums, [], [], [{ now: [0] }, {}, {}])
        for (const price of extras) {
          const copy = sums.map((x) => x + price), merged = [], space = copy.length * 2
          additions += copy.length
          const wide = () => [...merged, ...range(merged.length, space).map(() => '')]
          yield draw('add', `An extra for ${price}. ${sums.length === 1 ? `With it the plain waffle costs ${price} more.` : `With it every old choice costs ${price} more. That gives a second list, sorted like the first.`}`, sums, copy, wide(), [{}, { now: range(0, copy.length) }, {}])
          let i = 0
          for (let j = 0; j < copy.length; j++) {
            while (i < sums.length && sums[i] <= copy[j]) {
              merged.push(sums[i++])
              yield draw('old', `${sums[i - 1]} is ${sums[i - 1] === copy[j] ? 'as small as' : 'smaller than'} ${copy[j]}. It comes from the list without the extra.`, sums, copy, wide(), [{ now: [i - 1], gone: range(0, i - 1) }, { pair: [j], gone: range(0, j) }, { now: [merged.length - 1] }])
            }
            merged.push(copy[j])
            yield draw('new', i < sums.length ? `${copy[j]} is smaller than ${sums[i]}. It comes from the list with the extra.` : `The upper list is used up, so ${copy[j]} follows.`, sums, copy, wide(), [{ pair: i < sums.length ? [i] : [], gone: range(0, i) }, { now: [j], gone: range(0, j) }, { now: [merged.length - 1] }])
          }
          sums = merged
        }
        yield draw('end', `All extras are on the menu. ${some(sums.length, 'amount')} in order, with ${some(additions, 'addition')} and without sorting.`, [], [], sums, [{}, {}, { good: range(0, sums.length) }])
        return sums
      },
      code: {
        python: `
def surcharges(extras):
    sums = [0]                                  #@ begin
    for price in extras:
        more = [total + price for total in sums]   #@ add
        merged, i = [], 0
        for total in more:
            while i < len(sums) and sums[i] <= total:
                merged.append(sums[i])          #@ old
                i += 1
            merged.append(total)                #@ new
        sums = merged
    return sums                                 #@ end
`,
        js: `
function surcharges(extras) {
  let sums = [0];                               //@ begin
  for (const price of extras) {
    const more = sums.map((total) => total + price);   //@ add
    const merged = [];
    let i = 0;
    for (const total of more) {
      while (i < sums.length && sums[i] <= total) {
        merged.push(sums[i++]);                 //@ old
      }
      merged.push(total);                       //@ new
    }
    sums = merged;
  }
  return sums;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] surcharges(int[] extras) {
    int[] sums = {0};                           //@ begin
    for (int price : extras) {
      int[] merged = new int[2 * sums.length];
      int i = 0, k = 0;
      for (int total : sums) {
        int more = total + price;               //@ add
        while (i < sums.length && sums[i] <= more) {
          merged[k++] = sums[i++];              //@ old
        }
        merged[k++] = more;                     //@ new
      }
      sums = merged;
    }
    return sums;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> surcharges(const vector<int>& extras) {
  vector<int> sums = {0};                       //@ begin
  for (int price : extras) {
    vector<int> merged;
    size_t i = 0;
    for (int total : sums) {
      int more = total + price;                 //@ add
      while (i < sums.size() && sums[i] <= more) {
        merged.push_back(sums[i++]);            //@ old
      }
      merged.push_back(more);                   //@ new
    }
    sums = merged;
  }
  return sums;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists each amount only once',
      js: `
function surcharges(extras) {
  let sums = new Set([0]);
  for (const price of extras) sums = new Set([...sums, ...[...sums].map((x) => x + price)]);
  return [...sums].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Takes only extras that stand side by side',
      js: `
function surcharges(extras) {
  const sums = [0];
  for (let i = 0; i < extras.length; i++) {
    for (let j = i, sum = 0; j < extras.length; j++) sums.push(sum += extras[j]);
  }
  return sums.sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Hangs the second list on without merging',
      js: `
function surcharges(extras) {
  let sums = [0];
  for (const price of extras) sums = sums.concat(sums.map((x) => x + price));
  return sums;
}
`,
    },
    {
      name: 'Sorts the sums like words',
      js: `
function surcharges(extras) {
  let sums = [0];
  for (const price of extras) sums = sums.concat(sums.map((x) => x + price));
  return sums.sort();
}
`,
    },
  ],
  mistakes: [
    { title: 'Throwing equal amounts together', text: 'The list has one line for each choice, not for each amount. A set, or a check whether the amount is there already, loses lines.', wrong: 'Lists each amount only once', shows: { extras: [5, 5] } },
    { title: 'Taking neighbours only', text: 'Two loops with a beginning and an end reach 4 + 1 and 1 + 3, but never 4 + 3 without the one between them. A selection may have gaps.', wrong: 'Takes only extras that stand side by side', shows: { extras: [4, 1, 3] } },
    { title: 'Hanging on instead of merging', text: 'The copy begins with the price of the new extra, and old amounts can be larger than that. Both halves are sorted, the whole is not.', wrong: 'Hangs the second list on without merging', shows: { extras: [4, 1] } },
    { title: 'Sorting numbers as text', text: 'In JavaScript `sort()` without a comparison puts 10 before 2, because it compares the characters. Give it `(a, b) => a - b`.', wrong: 'Sorts the sums like words', shows: { extras: [10, 2] } },
  ],
  questions: [
    { q: 'Can a branch of the tree be cut off here?', a: 'No, because each end of the tree is a line of the answer. What can be saved is only the work on the way: additions that several selections share, and the sorting.' },
    { q: 'Why is merging cheaper than sorting?', a: 'Sorting has to find out the order from nothing. When merging, both lists are in order already, so the next number is one of two, and one comparison settles it.' },
    { q: 'Would a table of reachable sums not be quicker?', a: 'If you only want to know which amounts are possible, yes: with small prices a table has far fewer entries than there are selections. Here each selection counts, so the answer itself has 2ⁿ entries.' },
    { q: 'Does the order of the extras matter?', a: 'Not for the answer. The lists in between look different, but in the end each selection is in there once, and the list is sorted.' },
  ],
  related: ['all-selections-of-a-list', 'reach-a-sum-with-forty-numbers', 'merge-two-sorted-lists-in-place', 'each-number-at-most-once'],
}
