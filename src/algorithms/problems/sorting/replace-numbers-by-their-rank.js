const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const differentOf = (list) => [...new Set(list)]

export default {
  rank: 231,
  title: 'Replace numbers by their rank',
  known: ['coordinate compression', 'dense ranking'],
  also: ['rank transform of an array', 'compress values', 'order rank'],
  level: 'easy',
  sections: ['binary-search', 'offline-methods'],
  tags: ['sorting', 'coordinate compression', 'binary search'],
  topics: ['sorting', 'searching', 'fenwick-trees'],
  about: 'Turn the numbers of a list into 1, 2, 3 and so on, so that their order stays and equal numbers stay equal.',

  task: [
    'A collector weighs some stones and wants to put a small label on each one. The lightest stones get the label 1, the next heavier ones a 2, and so on without a gap. Stones of the same weight get the same label.',
    'You get the list `weights`. Return a list with the label of each stone, in the order in which the stones came.',
  ],
  call: {
    name: 'labelStones',
    takes: { weights: { type: 'int[]', label: 'Weights', min: 1, max: 1000000000, least: 0, upTo: 100000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { weights: [40, 10, 70, 10, 30, 70, 40] }, out: [3, 1, 4, 1, 2, 4, 3], why: 'There are four different weights: 10, 30, 40 and 70. They get 1, 2, 3 and 4. Both stones of 10 share the 1, and the 30 still gets a 2.' },
    { in: { weights: [900, 5, 1000] }, out: [2, 1, 3], why: 'How far apart the weights are does not matter, only their order.' },
    { in: { weights: [66, 66, 66] }, out: [1, 1, 1], why: 'There is only one weight, so there is only one label.' },
  ],
  limits: [
    { is: '0 to 100,000 stones', so: 'Comparing each stone with every weight takes up to 10 billion steps.' },
    { is: 'Weights from 1 to 1,000,000,000', so: 'A list with a place for each possible weight would have a billion places for at most 100,000 stones.' },
  ],
  hints: [
    'What does the label 3 of a stone say about the other weights? How many different ones are lighter?',
    'Write the different weights down once, in rising order. Where does the label of a weight stand in that list?',
    'Every stone now has to find its weight in a sorted list. That takes few looks. Or turn it around: walk along the sorted stones and hand out the labels as you go.',
  ],
  asks: {
    views: { weights: { type: 'row', label: 'weights' }, labels: { type: 'row', label: 'labels', index: false } },
    *steps({ weights }) {
      const right = [3, 1, 4, 1, 2, 4, 3]
      const draw = (say, tone, labels, marks = {}) => ({ say, vars: {}, weights: { cells: weights, tone }, labels: { cells: labels, tone: marks } })
      const only = (...at) => right.map((x, i) => (at.includes(i) ? x : null))
      yield draw('Seven stones with their weights. Each one needs a label.', {}, only())
      yield draw('10 is the smallest weight. Both stones that weigh 10 get the label 1.', { good: [1, 3] }, only(1, 3), { good: [1, 3] })
      yield draw('30 is the next heavier weight. It gets the 2, although two stones are lighter.', { good: [4] }, only(1, 3, 4), { good: [4] })
      yield draw('Giving it a 3 is wrong. Then nobody would have a 2, and the labels would have a gap.', { bad: [4] }, [null, 1, null, 1, 3, null, null], { bad: [4] })
      yield draw('40 gets a 3 and 70 a 4. That 70 is far away from 40 does not count.', { good: [0, 6], pair: [2, 5] }, right, { good: [0, 6], pair: [2, 5] })
      yield draw('Asked for are the labels in the order of the stones: 3, 1, 4, 1, 2, 4, 3.', {}, right, { good: range(0, 7) })
    },
  },
  cases: [
    { name: 'No stones', in: { weights: [] } },
    { name: 'One heavy stone', in: { weights: [5000] } },
    { name: 'Rising, all different', in: { weights: [2, 3, 5, 8, 9] } },
    { name: 'Falling, all different', in: { weights: [9, 8, 5, 3, 2] } },
    { name: 'Many equal light stones', in: { weights: [1, 1, 1, 1, 6, 2] } },
    { name: 'Weights of one, two and three digits', in: { weights: [9, 100, 10, 90, 1] } },
    { name: 'Smallest and largest weight', in: { weights: [1000000000, 1, 999999999, 2, 1000000000] } },
  ],
  large: [1000, 100000],
  random(r, n) { const top = n === undefined ? r.pick([4, 12, 300]) : r.pick([1000000000, Math.max(2, n)]); return { weights: r.ints(n ?? r.int(0, 8), 1, top) } },
  worst: (n) => ({ weights: Array.from({ length: n }, (_, i) => 1 + ((i * 7919) % 1000003) * 900) }),

  approaches: [
    {
      id: 'count-lighter-weights',
      name: 'Count the lighter weights for each stone',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With n different weights every stone is compared with all of them. For 100,000 stones that is 10 billion comparisons.',
      idea: [
        'Collect the different weights, each one once, in any order. For a stone go through this list and count how many weights are lighter. One more than that is its label.',
      ],
      right: 'If two different weights are lighter, they carry the labels 1 and 2, whichever they are, and the stone comes right after them with a 3. Because each weight is in the list only once, equal stones do not push the label up.',
      use: 'For short lists, or if there are only a few different values: with ten of them it is ten steps for each stone.',
      views: { weights: { type: 'row', label: 'weights' }, different: { type: 'set', label: 'different weights' }, labels: { type: 'row', label: 'labels', index: false } },
      *steps({ weights }) {
        const different = differentOf(weights), labels = weights.map(() => null)
        yield { at: 'collect', say: weights.length ? `Looked for: how many different weights are lighter than each stone. So collect every weight once: ${words(different)}.` : 'No stones, so there are no weights.', vars: {}, weights: { cells: weights }, different: { cells: different }, labels: { cells: labels } }
        for (const [i, w] of weights.entries()) {
          const lighter = different.filter((d) => d < w)
          labels[i] = lighter.length + 1
          yield { at: 'count', say: lighter.length ? `${words(lighter)} ${lighter.length === 1 ? 'is' : 'are'} lighter than ${w}. That ${lighter.length === 1 ? 'is one weight' : `makes ${lighter.length} weights`}, so the label is ${lighter.length + 1}.` : `No weight is lighter than ${w}. It gets the label 1.`, vars: { weight: w, lighter: lighter.length }, weights: { cells: weights, tone: { gone: range(0, i), now: [i] } }, different: { cells: different, tone: { pair: lighter, now: [w] } }, labels: { cells: labels, tone: { good: [i] } } }
        }
        yield { at: 'end', say: weights.length ? 'Every stone has its label.' : 'The answer is the empty list.', vars: {}, weights: { cells: weights }, different: { cells: different }, labels: { cells: labels, tone: { good: range(0, labels.length) } } }
        return labels
      },
      code: {
        python: `
def label_stones(weights):
    different = list(set(weights))               #@ collect
    labels = []
    for w in weights:
        lighter = sum(1 for d in different if d < w)   #@ count
        labels.append(lighter + 1)               #@ count
    return labels                                #@ end
`,
        js: `
function labelStones(weights) {
  const different = [...new Set(weights)];       //@ collect
  const labels = [];
  for (const w of weights) {
    let lighter = 0;
    for (const d of different) {                 //@ count
      if (d < w) lighter++;                      //@ count
    }
    labels.push(lighter + 1);                    //@ count
  }
  return labels;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] labelStones(int[] weights) {
    int[] different = Arrays.stream(weights).distinct().toArray();   //@ collect
    int[] labels = new int[weights.length];
    for (int i = 0; i < weights.length; i++) {
      int lighter = 0;
      for (int d : different) {                  //@ count
        if (d < weights[i]) lighter++;           //@ count
      }
      labels[i] = lighter + 1;                   //@ count
    }
    return labels;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> labelStones(const vector<int>& weights) {
  unordered_set<int> different(weights.begin(), weights.end());   //@ collect
  vector<int> labels;
  for (int w : weights) {
    int lighter = 0;
    for (int d : different) {                    //@ count
      if (d < w) lighter++;                      //@ count
    }
    labels.push_back(lighter + 1);               //@ count
  }
  return labels;                                 //@ end
}
`,
      },
    },
    {
      id: 'sort-and-search',
      name: 'Sort the different weights and search in them',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort, then a binary search with at most 17 looks for each of 100,000 stones.',
      idea: [
        'Sort the different weights. In this list the place already says how many are lighter: at place 0 none, at place 1 one, and so on. So the label is the place plus 1.',
        'A stone finds its weight by binary search. Look at the middle: if the weight there is too light, go on in the right half, if it is too heavy, in the left one, until the weight is found.',
      ],
      right: 'The list is sorted and holds nothing twice, so in front of a weight stand exactly the lighter ones, each of them once. That is the number the label is made of. The search always finds the weight, because every weight of a stone was put into the list.',
      use: 'The usual form when the ranks are only a step on the way. The sorted list also translates back: the weight for label 3 stands at place 2.',
      views: { weights: { type: 'row', label: 'weights' }, sorted: { type: 'row', label: 'different weights, sorted' }, labels: { type: 'row', label: 'labels', index: false } },
      *steps({ weights }) {
        const sorted = differentOf(weights).sort((a, b) => a - b), labels = weights.map(() => null)
        yield { at: 'sort', say: weights.length ? `Looked for: the place of each weight in the row of all different ones. Sort them and keep each one once: ${words(sorted)}.` : 'No stones, so the sorted list is empty.', vars: {}, weights: { cells: weights }, sorted: { cells: sorted }, labels: { cells: labels } }
        for (const [i, w] of weights.entries()) {
          const looks = []
          let low = 0, high = sorted.length - 1, place = (low + high) >> 1
          while (sorted[place] !== w) { looks.push(place); if (sorted[place] < w) low = place + 1; else high = place - 1; place = (low + high) >> 1 }
          labels[i] = place + 1
          const told = looks.map((m) => (sorted[m] < w ? `${sorted[m]} is too light, go right.` : `${sorted[m]} is too heavy, go left.`))
          yield { at: ['search', 'label'], say: `Search ${w}${told.length ? `: ${told.join(' Then ')} Now it is` : `, beginning in the middle. It is`} found at place ${place}, so the label is ${place + 1}.`, vars: { weight: w, place }, weights: { cells: weights, tone: { gone: range(0, i), now: [i] } }, sorted: { cells: sorted, at: { place }, tone: { pair: looks, now: [place] } }, labels: { cells: labels, tone: { good: [i] } } }
        }
        yield { at: 'end', say: weights.length ? 'Every stone has looked up its label.' : 'The answer is the empty list.', vars: {}, weights: { cells: weights }, sorted: { cells: sorted }, labels: { cells: labels, tone: { good: range(0, labels.length) } } }
        return labels
      },
      code: {
        python: `
from bisect import bisect_left

def label_stones(weights):
    ordered = sorted(set(weights))               #@ sort
    labels = []
    for w in weights:
        place = bisect_left(ordered, w)          #@ search
        labels.append(place + 1)                 #@ label
    return labels                                #@ end
`,
        js: `
function labelStones(weights) {
  const sorted = [...new Set(weights)].sort((a, b) => a - b);   //@ sort
  const labels = [];
  for (const w of weights) {
    let low = 0, high = sorted.length - 1, place = high >> 1;
    while (sorted[place] !== w) {                //@ search
      if (sorted[place] < w) low = place + 1;    //@ search
      else high = place - 1;                     //@ search
      place = (low + high) >> 1;
    }
    labels.push(place + 1);                      //@ label
  }
  return labels;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] labelStones(int[] weights) {
    int[] sorted = Arrays.stream(weights).sorted().distinct().toArray();   //@ sort
    int[] labels = new int[weights.length];
    for (int i = 0; i < weights.length; i++) {
      int place = Arrays.binarySearch(sorted, weights[i]);   //@ search
      labels[i] = place + 1;                     //@ label
    }
    return labels;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> labelStones(const vector<int>& weights) {
  vector<int> sorted = weights;
  sort(sorted.begin(), sorted.end());            //@ sort
  sorted.erase(unique(sorted.begin(), sorted.end()), sorted.end());   //@ sort
  vector<int> labels;
  for (int w : weights) {
    auto place = lower_bound(sorted.begin(), sorted.end(), w);   //@ search
    labels.push_back(place - sorted.begin() + 1);   //@ label
  }
  return labels;                                 //@ end
}
`,
      },
    },
    {
      id: 'walk-the-sorted-stones',
      name: 'Line up the stones and hand out labels',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort of the places, then a single walk. Nothing has to be searched and no list without repeats is needed.',
      idea: [
        'Do not sort the weights but the places of the stones: which one is the lightest, which one the next, and so on. The stones themselves stay where they are.',
        'Walk along this order with a label in hand. If the stone is heavier than the one before, take the next label, otherwise keep it. Write it at the place of the stone.',
      ],
      right: 'In the sorted order equal weights stand side by side, so the label changes exactly where a new weight begins. It goes up by one each time, which leaves no gap. And because places were sorted and not weights, every label lands at the stone it belongs to.',
      use: 'When you need the ranks once and for all. The same walk gives ranks of other kinds. For gaps after equal ones number the stones 1, 2, 3 as you go, and a new weight takes the number of its first stone as its label.',
      views: { weights: { type: 'row', label: 'weights' }, order: { type: 'grid', label: 'stones from light to heavy' }, labels: { type: 'row', label: 'labels', index: false } },
      *steps({ weights }) {
        const n = weights.length, order = range(0, n).sort((a, b) => weights[a] - weights[b]), labels = weights.map(() => null)
        const table = (tone = {}) => ({ rows: n ? [order.map((i) => weights[i]), order] : [[''], ['']], left: ['weight', 'place'], tone: Object.fromEntries(Object.entries(tone).map(([k, at]) => [k, at.flatMap((c) => [[0, c], [1, c]])])) })
        yield { at: 'sort', say: n ? `Looked for: the points at which a new weight begins. Sort the places by weight, and equal stones stand side by side. The lightest one is at place ${order[0]}.` : 'No stones, so there is nothing to sort.', vars: { label: 0 }, weights: { cells: weights }, order: table(), labels: { cells: labels } }
        let label = 0
        for (let j = 0; j < n; j++) {
          const i = order[j], w = weights[i], heavier = !j || w > weights[order[j - 1]]
          if (heavier) label++
          labels[i] = label
          yield { at: heavier ? ['next', 'write'] : 'write', say: !j ? `The lightest stone weighs ${w}. It begins with the label 1, written at place ${i}.` : heavier ? `${w} is heavier than ${weights[order[j - 1]]}. Take the next label, ${label}, and write it at place ${i}.` : `${w} again. The label stays ${label}, and it goes to place ${i}.`, vars: { label, place: i }, weights: { cells: weights, tone: { now: [i] } }, order: table({ gone: range(0, j), now: [j] }), labels: { cells: labels, tone: { good: [i] } } }
        }
        yield { at: 'end', say: n ? `The walk is over. ${label === 1 ? 'One label was' : `${label} labels were`} needed.` : 'The answer is the empty list.', vars: { label }, weights: { cells: weights }, order: table(), labels: { cells: labels, tone: { good: range(0, n) } } }
        return labels
      },
      code: {
        python: `
def label_stones(weights):
    order = sorted(range(len(weights)), key=weights.__getitem__)   #@ sort
    labels = [0] * len(weights)
    label, last = 0, None
    for i in order:
        if weights[i] != last:                   #@ next
            label += 1                           #@ next
        labels[i] = label                        #@ write
        last = weights[i]
    return labels                                #@ end
`,
        js: `
function labelStones(weights) {
  const order = weights.map((_, i) => i);
  order.sort((a, b) => weights[a] - weights[b]);   //@ sort
  const labels = Array(weights.length).fill(0);
  let label = 0, last = 0;
  for (const i of order) {
    if (weights[i] > last) label++;              //@ next
    labels[i] = label;                           //@ write
    last = weights[i];
  }
  return labels;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] labelStones(int[] weights) {
    Integer[] order = new Integer[weights.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> weights[a] - weights[b]);   //@ sort
    int[] labels = new int[weights.length];
    int label = 0, last = 0;
    for (int i : order) {
      if (weights[i] > last) label++;            //@ next
      labels[i] = label;                         //@ write
      last = weights[i];
    }
    return labels;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> labelStones(const vector<int>& weights) {
  vector<int> order(weights.size()), labels(weights.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) {
    return weights[a] < weights[b];              //@ sort
  });
  int label = 0, last = 0;
  for (int i : order) {
    if (weights[i] > last) label++;              //@ next
    labels[i] = label;                           //@ write
    last = weights[i];
  }
  return labels;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts lighter stones, so equal ones leave a gap',
      js: `
function labelStones(weights) {
  return weights.map((w) => 1 + weights.filter((x) => x < w).length);
}
`,
    },
    {
      name: 'Gives equal stones different labels',
      js: `
function labelStones(weights) {
  const order = weights.map((_, i) => i).sort((a, b) => weights[a] - weights[b]), labels = [];
  order.forEach((i, place) => { labels[i] = place + 1; });
  return labels;
}
`,
    },
    {
      name: 'Sorts the weights as text',
      js: `
function labelStones(weights) {
  const labels = new Map();
  [...new Set(weights)].sort().forEach((w, i) => labels.set(w, i + 1));
  return weights.map((w) => labels.get(w));
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting stones instead of weights', text: 'If two stones weigh 10, the next weight still gets a 2. Whoever counts all lighter stones gives it a 3, as in sports, where after two winners the third place follows.', wrong: 'Counts lighter stones, so equal ones leave a gap', shows: { weights: [10, 10, 30] } },
    { title: 'Forgetting to take out repeated weights', text: 'The place in the sorted list is the rank only if the list holds each weight once. With repeats every heavier stone gets a label that is too high. And if you just number the sorted stones, equal ones get different labels.', wrong: 'Gives equal stones different labels', shows: { weights: [7, 7, 9] } },
    { title: 'Sorting numbers as if they were words', text: 'In JavaScript `sort()` without a comparison puts 100 before 20. The binary search relies on the order and may then look for a weight for ever. With a map the labels follow the digits and not the weight.', wrong: 'Sorts the weights as text', shows: { weights: [20, 100] } },
    { title: 'Writing the labels in the sorted order', text: 'The answer has to follow the stones as they came. Sort the places and write at `labels[i]`, do not add the labels one after the other.' },
  ],
  questions: [
    { q: 'What are ranks good for?', a: 'Many methods need small whole numbers as places in a list: counters, Fenwick trees, segment trees. If only the order of the values matters, ranks take their place, and a billion possible values shrink to as many as there really are.' },
    { q: 'Can I use a map instead of the binary search?', a: 'Yes. Walk through the sorted different weights once and store the label for each weight. Then every stone looks up its label in one step. The sort before it is needed either way, so the time stays O(n log n).' },
    { q: 'Which kinds of ranks are there besides this one?', a: 'With 10, 10, 30 the dense rank gives 1, 1, 2. In sports it is 1, 1, 3, because two were better. Numbered through it is 1, 2, 3, and then equal values need a second rule for who goes first.' },
    { q: 'What gets lost when numbers are replaced by ranks?', a: 'The distances. 5 and 900 may become 1 and 2. Everything that only compares still works, but sums and differences need the old values. Keep the sorted list, it translates each rank back.' },
    { q: 'How do I rank numbers of two lists together?', a: 'Put both lists into one, sort it and drop the repeats. Then look up the numbers of either list in it. Ranks from two separate lists cannot be compared with each other.' },
  ],
}
