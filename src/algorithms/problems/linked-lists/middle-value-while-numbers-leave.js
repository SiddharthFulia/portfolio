const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const odd = (n) => (n % 2 ? n : Math.max(1, n - 1))
const byWeight = (weights) => range(0, weights.length).sort((a, b) => weights[a] - weights[b] || a - b)

export default {
  rank: 9019,
  title: 'Middle value while numbers leave',
  also: ['median after deletions', 'running median with removals', 'median maintenance', 'delete pairs and report the median'],
  level: 'hard',
  sections: ['sorting', 'heaps'],
  parts: { 'linked-lists': 'neighbours-that-change' },
  tags: ['sorting', 'linked list', 'two pointers', 'offline queries'],
  topics: ['linked-lists', 'sorting', 'fenwick-trees'],
  about: 'Numbers are taken out of a list two at a time. Name the middle value at the start and after each pair.',

  task: [
    'An odd number of pumpkins lies on a market stall. `weights[i]` is the weight of pumpkin `i`, counted from 0. Every customer buys exactly two. `sold` holds the numbers of the sold pumpkins: the first two went to the first customer, the next two to the second, and so on.',
    'A sign on the stall shows the **middle weight**: put the pumpkins that are still there into a row from light to heavy and take the one in the middle. Because two leave at a time, there is always exactly one.',
    'Return what the sign shows at the start and after each customer. No pumpkin is sold twice, and the numbers of the others do not change.',
  ],
  call: {
    name: 'middleWeights',
    takes: {
      weights: { type: 'int[]', label: 'Weight of each pumpkin', min: 1, max: 1000000000, least: 1, upTo: 99999, most: 8 },
      sold: { type: 'int[]', label: 'Sold ones, two per customer', min: 0, max: 99998, least: 0, upTo: 99998, most: 8 },
    },
    gives: 'int[]',
    valid({ weights, sold }) {
      if (weights.length % 2 === 0) return 'There has to be an odd number of pumpkins.'
      if (sold.length % 2) return 'Every customer buys two, so the list of the sold ones has an even length.'
      if (sold.some((i) => i >= weights.length)) return 'A pumpkin with this number does not exist.'
      if (new Set(sold).size < sold.length) return 'No pumpkin can be sold twice.'
    },
  },
  examples: [
    { in: { weights: [9, 7, 12, 4, 4], sold: [0, 1, 4, 3] }, out: [7, 4, 12], why: 'In order: 4, 4, 7, 9, 12, the middle is 7. The 9 and the 7 go, 4, 4, 12 stay, and the middle is 4. Then both fours go and 12 is left alone.' },
    { in: { weights: [5, 1, 8, 6, 3, 2, 7], sold: [1, 2, 5, 4] }, out: [5, 5, 6], why: 'The lightest and the heaviest go first, which leaves the middle where it is. Then 2 and 3 go, both lighter than the 5, and 5, 6, 7 are left.' },
    { in: { weights: [6], sold: [] }, out: [6], why: 'One pumpkin and no customer. The sign shows its weight.' },
  ],
  limits: [
    { is: '1 to 99,999 pumpkins, an odd number', so: 'Up to 49,999 customers. Sorting what is left after each one is billions of steps.' },
    { is: 'Each weight between 1 and 1,000,000,000', so: 'Too large to count how often each weight is there. Only the order matters.' },
  ],
  hints: [
    'Do you have to sort again when two pumpkins are missing? What does the order of the others do?',
    'Keep a finger on the middle one. How far can the middle move at most when two are sold?',
    'Both lighter: the middle moves to the next heavier one. One on each side: it stays. Think about what happens when the middle one itself is sold, and how to find the next one that is still there.',
  ],
  asks: {
    views: { weights: { type: 'row', label: 'the pumpkins and their numbers' }, row: { type: 'row', label: 'those still there, from light to heavy', index: false } },
    *steps({ weights }) {
      const order = byWeight(weights), ids = (list) => list.map((i) => `p${i}`)
      const draw = (say, gone, tone, mark) => {
        const here = order.filter((i) => !gone.includes(i))
        return { say, weights: { cells: weights, tone: { gone, ...mark } }, row: { cells: here.map((i) => weights[i]), ids: ids(here), tone } }
      }
      yield draw('Five pumpkins lie on the stall. Above each one stands its number.', [], {})
      yield draw('From light to heavy the 7 lies in the middle, two before it and two behind it. The sign shows 7.', [], { good: [2] })
      yield draw('12 has the middle number, but that says nothing. The order of the weights counts.', [], { good: [2] }, { bad: [2] })
      yield draw('The first customer takes pumpkins 0 and 1, the 9 and the 7.', [], { bad: [2, 3] }, { bad: [0, 1] })
      yield draw('4, 4 and 12 are left. The sign shows 4. The numbers 2, 3 and 4 stay as they are.', [0, 1], { good: [1] })
      yield draw('The second customer takes 4 and 3. Only the 12 is left. Return 7, 4, 12.', [0, 1, 4, 3], { good: [0] })
    },
  },
  hidden: [
    { name: 'A quiet day', in: { weights: [1], sold: [] }, breaks: 'Code that reads the first customer without asking whether there is one. The list has one sign even if nothing is sold.' },
    { name: 'As heavy as the middle one', in: { weights: [2, 4, 4], sold: [1, 2] }, breaks: 'Telling the side by the weight. Both sold ones weigh 4 like the middle one, but one of them is the middle one and the other lies behind it.', catches: ['Compares weights instead of places in the row'] },
    { name: 'The middle one and a heavier one', in: { weights: [10, 20, 30, 40, 50], sold: [2, 4] }, breaks: 'Going on to the next heavier one whenever the middle is sold. Here 10, 20 and 40 are left, so the middle moves to the lighter side.', catches: ['Always goes to the heavier side when the middle one is sold'] },
    { name: 'Two light ones at once', in: { weights: [1, 2, 3, 4, 5], sold: [0, 1] }, breaks: 'One step for each pumpkin that is missing on the light side. Two fewer on one side shift the middle by one place, not by two.', catches: ['Moves one step for each pumpkin sold'] },
    { name: 'The neighbours are gone already', in: { weights: [1, 2, 3, 4, 5, 6, 7], sold: [4, 1, 0, 2] }, breaks: 'Moving the finger one place on in the sorted row without asking who is still there. Beside the 4 lay the 5, and it was sold to the first customer.', catches: ['Steps onto pumpkins that are sold'] },
    { name: 'Four of one weight', in: { weights: [5, 5, 5, 8, 9, 5, 7], sold: [0, 3, 1, 2] }, breaks: 'Telling lighter from heavier by the weight. Four pumpkins weigh the same as the middle one, and some of them lie before it in the row.', catches: ['Compares weights instead of places in the row'] },
    { name: 'The smallest and the largest weight', in: { weights: [1000000000, 1, 999999999], sold: [0, 1] }, breaks: 'A table with one counter for every weight. It would need a billion counters for three pumpkins.', catches: ['Takes the middle number, not the middle weight'] },
    { name: 'Sold from the outside in', in: { weights: [6, 5, 4, 3, 2, 1, 7], sold: [5, 6, 4, 0, 3, 1] }, breaks: 'Moving the finger after every customer. Each one takes the lightest and the heaviest, one from each side, so the middle never changes.', catches: ['Takes the middle number, not the middle weight'] },
    { name: 'Largest size, the light ones first', size: 99999, make: 'worst', breaks: 'Sorting what is left after every customer. And a finger that goes one place on without asking lands on pumpkins that were sold long ago.', catches: ['sort-again', 'Steps onto pumpkins that are sold', 'Moves one step for each pumpkin sold'] },
    { name: 'Largest size, all weigh the same', size: 99999, make: (r, n, odd = n - 1 + (n % 2)) => ({ weights: Array(odd).fill(3), sold: r.shuffle(range(0, odd)).slice(0, odd - 1) }), want: ({ sold }) => Array(sold.length / 2 + 1).fill(3), breaks: 'Sorting again each time. Equal weights do not make that any shorter: 49,999 times the whole rest.', catches: ['sort-again'] },
    { name: 'Largest size, by chance', size: 99999, make: 'random', breaks: 'Anything that touches all remaining pumpkins for each customer, and every small mistake with the finger adds up over 49,999 sales.', catches: ['sort-again', 'Takes the middle number, not the middle weight', 'Always goes to the heavier side when the middle one is sold', 'Steps onto pumpkins that are sold'] },
  ],
  random(r, n = r.int(1, 8)) {
    const m = odd(n), all = r.shuffle(range(0, m))
    return { weights: r.ints(m, 1, n > 8 ? 1000000000 : r.pick([4, 30])), sold: all.slice(0, n > 8 ? m - 1 : 2 * r.int(0, (m - 1) / 2)) }
  },
  worst(n) {
    const m = odd(n)
    return { weights: range(1, m + 1), sold: range(0, m).filter((i) => i !== m >> 1) }
  },

  approaches: [
    {
      id: 'sort-again',
      name: 'Sort what is left each time',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'With n pumpkins there are about n / 2 customers, and after each one the rest is sorted again. For 99,999 pumpkins that means sorting 2.5 billion weights, all rounds together.',
      idea: 'Do what the sign describes. Strike out the sold pumpkins, collect the weights of the others, sort them and read the one in the middle. Then wait for the next customer and do it all again.',
      right: 'The list that is sorted holds exactly the pumpkins that are still there, and with an odd number there is one place with as many before as behind it. That is the definition of the middle weight.',
      use: 'For a few hundred pumpkins, or when the sign is read only once.',
      views: { weights: { type: 'row', label: 'weights' }, row: { type: 'row', label: 'sorted rest', index: false }, signs: { type: 'row', label: 'signs so far', index: false } },
      *steps({ weights, sold }) {
        const gone = [], signs = []
        for (let done = 0; done <= sold.length; done += 2) {
          const here = byWeight(weights).filter((i) => !gone.includes(i)), middle = here.length >> 1
          signs.push(weights[here[middle]])
          const m = here.length
          yield { at: ['sort', 'write'], say: m === 1 ? `Only the ${weights[here[0]]} is there. The sign shows it.` : `Sort the ${m} weights that are there. Place ${middle}, counted from 0, is the middle: ${weights[here[middle]]}.`, vars: { left: m, middle }, weights: { cells: weights, tone: { gone: [...gone] } }, row: { cells: here.map((i) => weights[i]), ids: here.map((i) => `p${i}`), at: { middle }, tone: { good: [middle] } }, signs: { cells: [...signs], tone: { good: [signs.length - 1] } } }
          if (done < sold.length) {
            const [a, b] = sold.slice(done, done + 2)
            yield { at: 'sell', say: `Customer ${done / 2 + 1} takes pumpkins ${a} and ${b}, the ${weights[a]} and the ${weights[b]}.`, vars: { left: m - 2 }, weights: { cells: weights, tone: { gone: [...gone], bad: [a, b] } }, row: { cells: here.map((i) => weights[i]), ids: here.map((i) => `p${i}`), tone: { bad: [here.indexOf(a), here.indexOf(b)] } } }
            gone.push(a, b)
          }
        }
        yield { at: 'end', say: 'No customer is left. Return the signs.', vars: {}, signs: { cells: [...signs], tone: { good: range(0, signs.length) } } }
        return signs
      },
      code: {
        python: `
def middle_weights(weights, sold):
    here, signs = [True] * len(weights), []
    for done in range(0, len(sold) + 1, 2):
        rest = [w for i, w in enumerate(weights) if here[i]]   #@ sort
        rest.sort()                                            #@ sort
        signs.append(rest[len(rest) // 2])                     #@ write
        for pumpkin in sold[done:done + 2]:                    #@ sell
            here[pumpkin] = False                              #@ sell
    return signs                                               #@ end
`,
        js: `
function middleWeights(weights, sold) {
  const here = Array(weights.length).fill(true), signs = [];
  for (let done = 0; done <= sold.length; done += 2) {
    const rest = weights.filter((_, i) => here[i]);        //@ sort
    rest.sort((a, b) => a - b);                            //@ sort
    signs.push(rest[rest.length >> 1]);                    //@ write
    for (const pumpkin of sold.slice(done, done + 2)) {    //@ sell
      here[pumpkin] = false;                               //@ sell
    }
  }
  return signs;                                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] middleWeights(int[] weights, int[] sold) {
    int n = weights.length;
    boolean[] gone = new boolean[n];
    int[] signs = new int[sold.length / 2 + 1];
    for (int done = 0; done <= sold.length; done += 2) {
      int[] rest = new int[n - done];
      int size = 0;
      for (int i = 0; i < n; i++) if (!gone[i]) rest[size++] = weights[i];   //@ sort
      Arrays.sort(rest);                                                     //@ sort
      signs[done / 2] = rest[size / 2];                                      //@ write
      for (int k = done; k < done + 2 && k < sold.length; k++) {             //@ sell
        gone[sold[k]] = true;                                                //@ sell
      }
    }
    return signs;                                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> middleWeights(vector<int>& weights, vector<int>& sold) {
  int n = weights.size();
  vector<bool> gone(n);
  vector<int> signs;
  for (size_t done = 0; done <= sold.size(); done += 2) {
    vector<int> rest;
    for (int i = 0; i < n; i++) if (!gone[i]) rest.push_back(weights[i]);    //@ sort
    sort(rest.begin(), rest.end());                                          //@ sort
    signs.push_back(rest[rest.size() / 2]);                                  //@ write
    for (size_t k = done; k < done + 2 && k < sold.size(); k++) {            //@ sell
      gone[sold[k]] = true;                                                  //@ sell
    }
  }
  return signs;                                                              //@ end
}
`,
      },
    },
    {
      id: 'count-in-a-tree',
      name: 'Count who is still there',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For 99,999 places a search makes at most 17 jumps, and a sale changes at most 17 counters. With 49,999 customers that is about 2.5 million steps besides the sorting.',
      idea: [
        'Sort once and give every pumpkin its place in the row. A sold one stays in the row as an empty place. Then the sign asks: which place holds number k of those still there, if k is the middle of the rest?',
        'To find it quickly, keep counters for blocks of places, as in a Fenwick tree: place 4 counts the places 1 to 4, place 6 counts 5 and 6, and so on. Starting with the largest block, skip a block when it holds too few, and look into it when it holds enough.',
      ],
      right: 'The blocks that are skipped lie side by side from the left, and together they always hold fewer than k pumpkins. At the end no block, not even a single place, can be added without reaching k. So the next place is the one where number k lies.',
      use: 'When any place can be asked for, not only the middle, or when pumpkins also come back. Then the finger of the next way is lost, and the counters still work.',
      views: { table: { type: 'grid', label: 'places in the sorted row' }, signs: { type: 'row', label: 'signs so far', index: false } },
      *steps({ weights, sold }) {
        const n = weights.length, order = byWeight(weights), place = []
        order.forEach((pumpkin, i) => { place[pumpkin] = i + 1 })
        const tree = range(0, n + 1).map((at) => at & -at), here = Array(n + 1).fill(1), signs = []
        const table = (tone = {}) => ({ rows: [order.map((i) => weights[i]), here.slice(1), tree.slice(1)], top: range(1, n + 1), left: ['weight', 'here', 'count'], tone })
        const block = (at) => (at & -at) === 1 ? `Place ${at} holds` : `Places ${at - (at & -at) + 1} to ${at} hold`
        let top = 1
        while (top * 2 <= n) top *= 2
        yield { at: ['sort', 'tree'], say: n === 1 ? 'One pumpkin, one place, one counter.' : `Sort once. Below each place stands how many are in its block. The block of place ${top} begins at place 1.`, vars: {}, table: table(), signs: { cells: [] } }
        for (let done = 0; done <= sold.length; done += 2) {
          let at = 0, need = (n - done + 1) / 2
          const k = need, tried = [], passed = []
          for (let step = top; step; step >>= 1) {
            if (at + step > n) continue
            const has = tree[at + step]
            if (has < need) { passed.push(at + step); at += step; need -= has; tried.push(`${block(at)} ${has}: skip, ${need} to go.`) } else tried.push(`${block(at + step)} ${has}: enough.`)
          }
          signs.push(weights[order[at]])
          yield { at: ['find', ...(passed.length ? ['skip'] : []), 'write'], say: `Number ${k} of ${n - done} is the middle. ${tried.join(' ')} So place ${at + 1}, the ${weights[order[at]]}.`, vars: { at }, table: table({ kept: range(0, at).map((c) => [1, c]), pair: passed.map((p) => [2, p - 1]), good: [[0, at], [1, at]] }), signs: { cells: [...signs], tone: { good: [signs.length - 1] } } }
          const pair = sold.slice(done, done + 2), changed = new Set()
          for (const pumpkin of pair) {
            here[place[pumpkin]] = 0
            for (let i = place[pumpkin]; i <= n; i += i & -i) { tree[i]--; changed.add(i) }
          }
          if (pair.length) yield { at: 'sell', say: `${weights[pair[0]]} and ${weights[pair[1]]} are sold, places ${place[pair[0]]} and ${place[pair[1]]}. Only the counters of blocks with these places go down.`, vars: {}, table: table({ bad: pair.flatMap((p) => [[0, place[p] - 1], [1, place[p] - 1]]), now: [...changed].map((i) => [2, i - 1]) }), signs: { cells: [...signs] } }
        }
        yield { at: 'end', say: 'No customer is left. Return the signs.', vars: {}, table: table(), signs: { cells: [...signs], tone: { good: range(0, signs.length) } } }
        return signs
      },
      code: {
        python: `
def middle_weights(weights, sold):
    n = len(weights)
    order = sorted(range(n), key=lambda i: weights[i])   #@ sort
    place = [0] * n                                      #@ sort
    for at, pumpkin in enumerate(order):                 #@ sort
        place[pumpkin] = at + 1                          #@ sort
    tree = [at & -at for at in range(n + 1)]             #@ tree
    signs = []
    for done in range(0, len(sold) + 1, 2):
        at, k, step = 0, (n - done + 1) // 2, 1 << 16    #@ find
        while step:                                      #@ find
            if at + step <= n and tree[at + step] < k:   #@ find
                at += step                               #@ skip
                k -= tree[at]                            #@ skip
            step //= 2                                   #@ find
        signs.append(weights[order[at]])                 #@ write
        for pumpkin in sold[done:done + 2]:              #@ sell
            i = place[pumpkin]                           #@ sell
            while i <= n:                                #@ sell
                tree[i] -= 1                             #@ sell
                i += i & -i                              #@ sell
    return signs                                         #@ end
`,
        js: `
function middleWeights(weights, sold) {
  const n = weights.length, place = Array(n), signs = [];
  const order = weights.map((_, i) => i).sort((a, b) => weights[a] - weights[b]);   //@ sort
  order.forEach((pumpkin, at) => { place[pumpkin] = at + 1; });   //@ sort
  const tree = Array.from({ length: n + 1 }, (_, at) => at & -at);   //@ tree
  for (let done = 0; done <= sold.length; done += 2) {
    let at = 0, k = (n - done + 1) / 2;                         //@ find
    for (let step = 1 << 16; step; step >>= 1) {                //@ find
      if (at + step <= n && tree[at + step] < k) {              //@ find
        at += step;                                             //@ skip
        k -= tree[at];                                          //@ skip
      }
    }
    signs.push(weights[order[at]]);                             //@ write
    for (let s = done; s < done + 2 && s < sold.length; s++) {  //@ sell
      for (let i = place[sold[s]]; i <= n; i += i & -i) tree[i]--;   //@ sell
    }
  }
  return signs;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] middleWeights(int[] weights, int[] sold) {
    int n = weights.length;
    Integer[] order = new Integer[n];                                 //@ sort
    for (int i = 0; i < n; i++) order[i] = i;                         //@ sort
    Arrays.sort(order, Comparator.comparingInt(i -> weights[i]));     //@ sort
    int[] place = new int[n], tree = new int[n + 1];
    for (int at = 0; at < n; at++) place[order[at]] = at + 1;         //@ sort
    for (int at = 1; at <= n; at++) tree[at] = at & -at;              //@ tree
    int[] signs = new int[sold.length / 2 + 1];
    for (int done = 0; done <= sold.length; done += 2) {
      int at = 0, k = (n - done + 1) / 2;                             //@ find
      for (int step = 1 << 16; step > 0; step >>= 1) {                //@ find
        if (at + step <= n && tree[at + step] < k) {                  //@ find
          at += step;                                                 //@ skip
          k -= tree[at];                                              //@ skip
        }
      }
      signs[done / 2] = weights[order[at]];                           //@ write
      for (int s = done; s < done + 2 && s < sold.length; s++) {      //@ sell
        for (int i = place[sold[s]]; i <= n; i += i & -i) tree[i]--;  //@ sell
      }
    }
    return signs;                                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> middleWeights(vector<int>& weights, vector<int>& sold) {
  int n = weights.size(), m = sold.size();
  vector<int> order(n), place(n), tree(n + 1), signs;
  iota(order.begin(), order.end(), 0);                                //@ sort
  sort(order.begin(), order.end(),                                    //@ sort
       [&](int a, int b) { return weights[a] < weights[b]; });        //@ sort
  for (int at = 0; at < n; at++) place[order[at]] = at + 1;           //@ sort
  for (int at = 1; at <= n; at++) tree[at] = at & -at;                //@ tree
  for (int done = 0; done <= m; done += 2) {
    int at = 0, k = (n - done + 1) / 2;                               //@ find
    for (int step = 1 << 16; step; step >>= 1) {                      //@ find
      if (at + step <= n && tree[at + step] < k) {                    //@ find
        at += step;                                                   //@ skip
        k -= tree[at];                                                //@ skip
      }
    }
    signs.push_back(weights[order[at]]);                              //@ write
    for (int s = done; s < done + 2 && s < m; s++) {                  //@ sell
      for (int i = place[sold[s]]; i <= n; i += i & -i) tree[i]--;    //@ sell
    }
  }
  return signs;                                                       //@ end
}
`,
      },
    },
    {
      id: 'finger-in-the-chain',
      name: 'Keep a finger on the middle',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The one sorting at the start is the n log n. After it, each customer costs two comparisons, at most one step of the finger and four arrows, whatever the size of the stall.',
      idea: [
        'Sort once and chain the pumpkins up, each one knowing the next lighter and the next heavier. A sold pumpkin leaves the chain when its two neighbours join hands. The others stay in order, so nothing has to be sorted again.',
        'Put a finger on the middle one. Before the sale there are as many lighter as heavier ones in the row. If both sold lie before the finger, two are missing there, and the finger has to go one step to the heavier side. If both lie behind it, one step to the lighter side. One on each side: it stays.',
        'When the middle one is sold itself, count it to the side of the other: with a lighter one the finger goes to the heavier side, with a heavier one to the lighter side.',
      ],
      right: 'Say there are h pumpkins on each side. If two go from the light side, h − 2 are left there and h on the other. After one step to the heavier side the old middle counts as light, so h − 1 lie on each side. If the middle goes with a light one, h − 1 light and h heavy ones are left, and one step gives h − 1 on each side again. The other cases are the mirror image. The step is made before the two leave, and it always leads away from them, so the finger never lands on a sold pumpkin.',
      use: 'When all numbers are there at the start and only leave. If new ones come in between, use two heaps or a balanced tree.',
      views: { chain: { type: 'list', label: 'chain from light to heavy' }, weights: { type: 'row', label: 'weights and numbers' }, signs: { type: 'row', label: 'signs so far', index: false } },
      *steps({ weights, sold }) {
        const n = weights.length, order = byWeight(weights), place = []
        order.forEach((pumpkin, i) => { place[pumpkin] = i })
        const next = range(0, n).map((i) => (i + 1 < n ? i + 1 : null)), prev = range(0, n).map((i) => i - 1), left = [], gone = []
        const chain = (tone, at) => ({ cells: order.map((i) => weights[i]), next: [...next], at, tone: { gone: [...left], ...tone } })
        let middle = n >> 1
        const signs = [weights[order[middle]]]
        const name = (i) => weights[order[i]]
        yield { at: ['sort', 'chain', 'start'], say: n === 1 ? 'One pumpkin is the middle one.' : `Sort once and chain up. ${n >> 1} lie before the finger and ${n >> 1} behind it. The sign shows ${name(middle)}.`, vars: {}, chain: chain({ good: [middle] }, { middle }), weights: { cells: weights }, signs: { cells: [...signs], tone: { good: [0] } } }
        for (let i = 0; i < sold.length; i += 2) {
          const pair = sold.slice(i, i + 2), [low, high] = pair.map((p) => place[p]).sort((a, b) => a - b)
          const both = `Sold: ${name(low)} and ${name(high)}.`, old = middle
          const way = high <= middle ? 'right' : low >= middle ? 'left' : 'stay'
          if (way === 'right') middle = next[middle]
          if (way === 'left') middle = prev[middle]
          const why = way === 'right' ? (high === old ? 'The middle one and one before it, so the finger steps to the heavier side' : 'Both lie before the finger, so it steps to the heavier side') : way === 'left' ? (low === old ? 'The middle one and one behind it, so the finger steps to the lighter side' : 'Both lie behind the finger, so it steps to the lighter side') : 'One lies on each side'
          yield { at: ['pair', ...(way === 'right' ? ['right'] : way === 'left' ? ['other', 'left'] : ['other'])], say: `${both} ${why}${way === 'stay' ? `. The finger stays on the ${name(middle)}` : `, to the ${name(middle)}`}.`, vars: {}, chain: chain({ bad: [low, high], now: [middle] }, { middle }), weights: { cells: weights, tone: { gone: [...gone], bad: pair } }, signs: { cells: [...signs] } }
          for (const at of [low, high]) {
            if (prev[at] >= 0) next[prev[at]] = next[at]
            if (next[at] !== null) prev[next[at]] = prev[at]
          }
          left.push(low, high)
          gone.push(...pair)
          signs.push(name(middle))
          const side = (n - gone.length - 1) / 2
          yield { at: ['leave', 'write'], say: `Both leave the chain and their neighbours join hands. ${side ? `Now ${side} ${side === 1 ? 'lies' : 'lie'} on each side.` : 'One is left.'} The sign shows ${name(middle)}.`, vars: {}, chain: chain({ good: [middle] }, { middle }), weights: { cells: weights, tone: { gone: [...gone] } }, signs: { cells: [...signs], tone: { good: [signs.length - 1] } } }
        }
        yield { at: 'end', say: 'No customer is left. Return the signs.', vars: {}, signs: { cells: [...signs], tone: { good: range(0, signs.length) } } }
        return signs
      },
      code: {
        python: `
def middle_weights(weights, sold):
    n = len(weights)
    order = sorted(range(n), key=lambda i: weights[i])   #@ sort
    place = [0] * n                                      #@ sort
    for at, pumpkin in enumerate(order, 1):              #@ sort
        place[pumpkin] = at                              #@ sort
    lighter = list(range(-1, n + 1))                     #@ chain
    heavier = list(range(1, n + 3))                      #@ chain
    middle = (n + 1) // 2                                #@ start
    signs = [weights[order[middle - 1]]]                 #@ start
    for i in range(0, len(sold), 2):
        a, b = place[sold[i]], place[sold[i + 1]]        #@ pair
        low, high = min(a, b), max(a, b)                 #@ pair
        if high <= middle:                               #@ pair
            middle = heavier[middle]                     #@ right
        elif low >= middle:                              #@ other
            middle = lighter[middle]                     #@ left
        for at in (low, high):                           #@ leave
            heavier[lighter[at]] = heavier[at]           #@ leave
            lighter[heavier[at]] = lighter[at]           #@ leave
        signs.append(weights[order[middle - 1]])         #@ write
    return signs                                         #@ end
`,
        js: `
function middleWeights(weights, sold) {
  const n = weights.length, place = Array(n);
  const order = weights.map((_, i) => i).sort((a, b) => weights[a] - weights[b]);   //@ sort
  order.forEach((pumpkin, at) => { place[pumpkin] = at + 1; });       //@ sort
  const lighter = Array.from({ length: n + 2 }, (_, at) => at - 1);   //@ chain
  const heavier = Array.from({ length: n + 2 }, (_, at) => at + 1);   //@ chain
  let middle = (n + 1) / 2;                                           //@ start
  const signs = [weights[order[middle - 1]]];                         //@ start
  for (let i = 0; i < sold.length; i += 2) {
    const a = place[sold[i]], b = place[sold[i + 1]];                 //@ pair
    const low = Math.min(a, b), high = Math.max(a, b);                //@ pair
    if (high <= middle) middle = heavier[middle];                     //@ pair right
    else if (low >= middle) middle = lighter[middle];                 //@ other left
    for (const at of [low, high]) {                                   //@ leave
      heavier[lighter[at]] = heavier[at];                             //@ leave
      lighter[heavier[at]] = lighter[at];                             //@ leave
    }
    signs.push(weights[order[middle - 1]]);                           //@ write
  }
  return signs;                                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] middleWeights(int[] weights, int[] sold) {
    int n = weights.length;
    Integer[] order = new Integer[n];                                 //@ sort
    for (int i = 0; i < n; i++) order[i] = i;                         //@ sort
    Arrays.sort(order, Comparator.comparingInt(i -> weights[i]));     //@ sort
    int[] place = new int[n], lighter = new int[n + 2], heavier = new int[n + 2];
    for (int at = 1; at <= n; at++) place[order[at - 1]] = at;        //@ sort
    for (int at = 0; at <= n + 1; at++) {                             //@ chain
      lighter[at] = at - 1;                                           //@ chain
      heavier[at] = at + 1;                                           //@ chain
    }
    int middle = (n + 1) / 2;                                         //@ start
    int[] signs = new int[sold.length / 2 + 1];
    signs[0] = weights[order[middle - 1]];                            //@ start
    for (int i = 0; i < sold.length; i += 2) {
      int a = place[sold[i]], b = place[sold[i + 1]];                 //@ pair
      int low = Math.min(a, b), high = Math.max(a, b);                //@ pair
      if (high <= middle) middle = heavier[middle];                   //@ pair right
      else if (low >= middle) middle = lighter[middle];               //@ other left
      for (int at : new int[] {low, high}) {                          //@ leave
        heavier[lighter[at]] = heavier[at];                           //@ leave
        lighter[heavier[at]] = lighter[at];                           //@ leave
      }
      signs[i / 2 + 1] = weights[order[middle - 1]];                  //@ write
    }
    return signs;                                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> middleWeights(vector<int>& weights, vector<int>& sold) {
  int n = weights.size();
  vector<int> order(n), place(n), lighter(n + 2), heavier(n + 2);
  iota(order.begin(), order.end(), 0);                                //@ sort
  sort(order.begin(), order.end(),                                    //@ sort
       [&](int a, int b) { return weights[a] < weights[b]; });        //@ sort
  for (int at = 1; at <= n; at++) place[order[at - 1]] = at;          //@ sort
  for (int at = 0; at <= n + 1; at++) {                               //@ chain
    lighter[at] = at - 1;                                             //@ chain
    heavier[at] = at + 1;                                             //@ chain
  }
  int middle = (n + 1) / 2;                                           //@ start
  vector<int> signs = {weights[order[middle - 1]]};                   //@ start
  for (size_t i = 0; i < sold.size(); i += 2) {
    int a = place[sold[i]], b = place[sold[i + 1]];                   //@ pair
    int low = min(a, b), high = max(a, b);                            //@ pair
    if (high <= middle) middle = heavier[middle];                     //@ pair right
    else if (low >= middle) middle = lighter[middle];                 //@ other left
    for (int at : {low, high}) {                                      //@ leave
      heavier[lighter[at]] = heavier[at];                             //@ leave
      lighter[heavier[at]] = lighter[at];                             //@ leave
    }
    signs.push_back(weights[order[middle - 1]]);                      //@ write
  }
  return signs;                                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the middle number, not the middle weight',
      js: `
function middleWeights(weights, sold) {
  const n = weights.length, signs = [];
  const before = Array.from({ length: n + 2 }, (_, i) => i - 1), after = Array.from({ length: n + 2 }, (_, i) => i + 1);
  let middle = (n + 1) / 2;
  signs.push(weights[middle - 1]);
  for (let i = 0; i < sold.length; i += 2) {
    const low = Math.min(sold[i], sold[i + 1]) + 1, high = Math.max(sold[i], sold[i + 1]) + 1;
    if (high <= middle) middle = after[middle]; else if (low >= middle) middle = before[middle];
    for (const at of [low, high]) { after[before[at]] = after[at]; before[after[at]] = before[at]; }
    signs.push(weights[middle - 1]);
  }
  return signs;
}
`,
    },
    {
      name: 'Compares weights instead of places in the row',
      js: `
function middleWeights(weights, sold) {
  const n = weights.length, place = Array(n);
  const order = weights.map((_, i) => i).sort((a, b) => weights[a] - weights[b]);
  order.forEach((p, at) => { place[p] = at + 1; });
  const lighter = Array.from({ length: n + 2 }, (_, at) => at - 1), heavier = Array.from({ length: n + 2 }, (_, at) => at + 1);
  let middle = (n + 1) / 2;
  const signs = [weights[order[middle - 1]]];
  for (let i = 0; i < sold.length; i += 2) {
    const a = weights[sold[i]], b = weights[sold[i + 1]], m = weights[order[middle - 1]];
    if (Math.max(a, b) <= m) middle = heavier[middle]; else if (Math.min(a, b) >= m) middle = lighter[middle];
    for (const at of [place[sold[i]], place[sold[i + 1]]]) { heavier[lighter[at]] = heavier[at]; lighter[heavier[at]] = lighter[at]; }
    signs.push(weights[order[middle - 1]] ?? 0);
  }
  return signs;
}
`,
    },
    {
      name: 'Always goes to the heavier side when the middle one is sold',
      js: `
function middleWeights(weights, sold) {
  const n = weights.length, place = Array(n);
  const order = weights.map((_, i) => i).sort((a, b) => weights[a] - weights[b]);
  order.forEach((p, at) => { place[p] = at + 1; });
  const lighter = Array.from({ length: n + 2 }, (_, at) => at - 1), heavier = Array.from({ length: n + 2 }, (_, at) => at + 1);
  let middle = (n + 1) / 2;
  const signs = [weights[order[middle - 1]]];
  for (let i = 0; i < sold.length; i += 2) {
    const a = place[sold[i]], b = place[sold[i + 1]], low = Math.min(a, b), high = Math.max(a, b), old = middle;
    for (const at of [low, high]) { heavier[lighter[at]] = heavier[at]; lighter[heavier[at]] = lighter[at]; }
    if (high <= old || low === old) middle = heavier[old]; else if (low > old) middle = lighter[old];
    if (middle > n) middle = lighter[n + 1];
    signs.push(weights[order[middle - 1]]);
  }
  return signs;
}
`,
    },
    {
      name: 'Steps onto pumpkins that are sold',
      js: `
function middleWeights(weights, sold) {
  const n = weights.length, place = Array(n);
  const order = weights.map((_, i) => i).sort((a, b) => weights[a] - weights[b]);
  order.forEach((p, at) => { place[p] = at; });
  let middle = n >> 1;
  const signs = [weights[order[middle]]];
  for (let i = 0; i < sold.length; i += 2) {
    const a = place[sold[i]], b = place[sold[i + 1]];
    if (Math.max(a, b) <= middle) middle++; else if (Math.min(a, b) >= middle) middle--;
    signs.push(weights[order[middle]]);
  }
  return signs;
}
`,
    },
    {
      name: 'Moves one step for each pumpkin sold',
      js: `
function middleWeights(weights, sold) {
  const n = weights.length, place = Array(n);
  const order = weights.map((_, i) => i).sort((a, b) => weights[a] - weights[b]);
  order.forEach((p, at) => { place[p] = at + 1; });
  const lighter = Array.from({ length: n + 2 }, (_, at) => at - 1), heavier = Array.from({ length: n + 2 }, (_, at) => at + 1);
  let middle = (n + 1) / 2;
  const signs = [weights[order[middle - 1]]];
  for (let i = 0; i < sold.length; i += 2) {
    for (const pumpkin of [sold[i], sold[i + 1]]) {
      const at = place[pumpkin];
      if (at <= middle) { if (heavier[middle] <= n) middle = heavier[middle]; else middle = lighter[middle]; } else if (lighter[middle] >= 1) middle = lighter[middle];
      heavier[lighter[at]] = heavier[at];
      lighter[heavier[at]] = lighter[at];
    }
    signs.push(weights[order[middle - 1]] ?? 0);
  }
  return signs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing weights with the middle weight', text: 'With equal weights nobody can tell from the weight on which side of the finger a pumpkin lies. Its place in the sorted row says it, and no two have the same place.', wrong: 'Compares weights instead of places in the row', shows: { weights: [1, 6, 6], sold: [2, 1] } },
    { title: 'One direction when the middle one is sold', text: 'Say the middle one is sold together with the heaviest of all. Then more pumpkins are left below the finger than above it, so it has to go down and not up. Look at the second pumpkin before you move.', wrong: 'Always goes to the heavier side when the middle one is sold', shows: { weights: [1, 2, 3, 4, 5], sold: [2, 3] } },
    { title: 'Counting places instead of following arrows', text: 'If you move the finger with `middle + 1` or `middle - 1`, it may land on a pumpkin that an earlier customer took home. Only the arrows of the chain lead past the empty places.', wrong: 'Steps onto pumpkins that are sold', shows: { weights: [1, 2, 3, 4, 5], sold: [3, 0, 1, 2] } },
    { title: 'Two steps because two are missing', text: 'If two go on one side, the middle shifts by one place. Each pumpkin that leaves shifts it by half a place, and two halves make one.', wrong: 'Moves one step for each pumpkin sold', shows: { weights: [1, 2, 3, 4, 5], sold: [0, 1] } },
  ],
  questions: [
    { q: 'What if only one number leaves at a time?', a: 'Then every second time the count is even and there are two middle ones. Keep the finger on the lower of the two and add a note whether the count is odd or even. The finger still moves by at most one node.' },
    { q: 'Why not two heaps?', a: 'They work as well: one for the lighter half, one for the heavier half. But a heap can only give away its top. A pumpkin sold from the inside has to be marked and thrown away later, when it reaches the top.' },
    { q: 'Could I read the sales backwards?', a: 'Yes. Then pumpkins come back instead of leaving, and two heaps without any marking are enough. The price is that all sales must be known before the first answer.' },
    { q: 'What are the extra places 0 and n + 1 for?', a: 'The chain has a post at either end. The lightest and the heaviest pumpkin then have neighbours too, and taking them out needs no special case.' },
  ],
  related: ['middle-value-of-a-stream', 'middle-of-every-window', 'closest-earlier-value-for-every-day'],
}
