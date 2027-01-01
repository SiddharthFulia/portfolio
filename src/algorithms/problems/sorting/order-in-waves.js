const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rises = (i) => i % 2 === 0 // the step from place i to the next one
const wrongStep = (row, i) => (rises(i) ? row[i] > row[i + 1] : row[i] < row[i + 1])
const swapped = (row, i, j) => row.map((x, p) => (p === i ? row[j] : p === j ? row[i] : x))

export default {
  rank: 714,
  title: 'Order in waves',
  also: ['wave sort', 'wiggle sort', 'zigzag order of a list', 'sort a list in wave form'],
  level: 'medium',
  sections: ['arrays'],
  tags: ['sorting', 'greedy'],
  topics: ['sorting', 'arrays'],
  about: 'Rearrange a list so that it goes up and down in turn. That needs much less than a sorted list, and one walk is enough.',

  task: [
    'A fence is to get a wavy top. The planks are cut already, and `planks` holds their heights. They may be put up in any order, but from one plank to the next the top has to go up, then down, then up again, and so on.',
    'Return the heights in such an order. The first step goes up. Two neighbours of the same height are allowed, they count as a step up or down, as needed. Every plank is used. Mostly there are many right orders, and any of them will do.',
  ],
  call: {
    name: 'orderInWaves',
    takes: { planks: { type: 'int[]', label: 'Planks', min: 0, max: 99999, least: 1, upTo: 50000, most: 10 } },
    gives: 'int[]',
  },
  same(got, want, { planks }) {
    if (!Array.isArray(got) || got.length !== planks.length || !got.every(Number.isInteger)) return false
    const a = [...got].sort((x, y) => x - y), b = [...planks].sort((x, y) => x - y)
    return a.every((x, i) => x === b[i]) && range(0, got.length - 1).every((i) => !wrongStep(got, i))
  },
  examples: [
    { in: { planks: [7, 3, 8, 2, 5, 9, 4] }, out: [3, 8, 2, 7, 5, 9, 4], why: '3 up to 8, down to 2, up to 7, down to 5, up to 9, down to 4. Another right answer is 2, 4, 3, 7, 5, 9, 8.' },
    { in: { planks: [6, 6, 1] }, out: [6, 6, 1], why: 'From 6 to 6 counts as a step up here, and 1 is lower. The order 1, 6, 6 is right, too.' },
    { in: { planks: [10, 20, 30, 40] }, out: [10, 30, 20, 40], why: 'Up to 30, down to 20, up to 40. The list as given fails at its second step, which goes up as well.' },
  ],
  limits: [
    { is: '1 to 50,000 planks', so: 'Sorting them is quick enough. But one walk with 49,999 comparisons does it as well.' },
    { is: 'Heights from 0 to 99,999', so: 'Equal heights will occur, so compare with care: equal is never wrong.' },
  ],
  hints: [
    'In a sorted list every step goes up. Every second step has to be turned round. What happens if you swap the two planks of every second pair?',
    'Do you need the sorted list at all? Walk along the row as it is given. When a step goes the wrong way, swap its two planks. Then this step is right.',
    'Does such a swap spoil the step before? It was meant to go up to a plank, and now an even higher one stands there.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'planks', bars: true } },
    *steps({ planks }) {
      const good = [3, 8, 2, 7, 5, 9, 4], n = planks.length
      yield { say: 'Seven planks for a fence. In this order the top is not a proper wave.', vars: {}, row: { cells: planks } }
      yield { say: 'The first step has to go up. Here it goes down, from 7 to 3.', vars: {}, row: { cells: planks, tone: { bad: [0, 1] } } }
      yield { say: 'In this order it fits. The planks at places 1, 3 and 5 are the tops of the waves.', vars: {}, row: { cells: good, tone: { good: range(0, n).filter((i) => i % 2) } } }
      yield { say: 'Each top is at least as high as both of its neighbours. More is not asked for: 8 may stand before 9 or behind it.', vars: {}, row: { cells: good, tone: { good: [1, 5], pair: [0, 2, 4, 6] } } }
      yield { say: 'Return the heights from left to right. Any right order counts.', vars: { answer: '[3, 8, 2, 7, 5, 9, 4]' }, row: { cells: good } }
    },
  },
  cases: [
    { name: 'One plank', in: { planks: [5] } },
    { name: 'Two planks, the higher one first', in: { planks: [9, 2] } },
    { name: 'All of the same height', in: { planks: [4, 4, 4, 4] } },
    { name: 'Sorted already', in: { planks: [2, 4, 6, 8, 11] } },
    { name: 'The highest planks at the end', in: { planks: [3, 1, 4, 8, 9] } },
    { name: 'Two steps wrong in a row', in: { planks: [6, 2, 9, 1, 4, 7] } },
    { name: 'Falling all the way', in: { planks: [6, 5, 4, 3, 2, 1, 0] } },
    { name: 'A wave that begins with a step down', in: { planks: [8, 1, 7, 2, 6] } },
    { name: 'Two heights only', in: { planks: [1, 0, 0, 1, 1, 0, 1, 0] } },
    { name: 'Numbers of different length', in: { planks: [100, 20, 3, 99999] } },
  ],
  large: [15, 50000],
  random: (r, n = r.int(1, 9)) => ({ planks: r.ints(n, 0, n > 1000 ? 99999 : r.pick([4, 9, 99])) }),
  worst: (n) => ({ planks: range(0, n).map((i) => n - i) }),

  approaches: [
    {
      id: 'smallest-then-largest',
      name: 'The lowest plank, the highest, and so on in turn',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each place the whole rest is searched, together n · n / 2 looks. For 50,000 planks that is 1.25 billion. The copy at the start only leaves the input as it was.',
      idea: [
        'A valley needs a low plank, a top needs a high one. So put up the lowest of all planks first, then the highest of the rest, then the lowest of the rest, and so on.',
        'Each time the chosen plank changes places with the one that stands where it has to go. So no second list is needed.',
      ],
      right: 'A plank in a valley was the lowest of all that were left. The one behind it is one of those, so it cannot be lower. A plank on a top was the highest of all that were left, so the next one cannot be higher. So every step goes the right way.',
      use: 'For a few planks, or when the first waves are to be the highest. Towards the end they get lower.',
      views: { row: { type: 'row', label: 'planks', bars: true } },
      *steps({ planks }) {
        const n = planks.length
        let row = planks
        yield { at: 'begin', say: n > 1 ? 'Begin with the first place. It is a valley, so it needs a low plank.' : 'One plank has no neighbour. There is nothing to do.', vars: {}, row: { cells: row } }
        for (let i = 0; i < n - 1; i++) {
          const rest = row.slice(i), x = rises(i) ? Math.min(...rest) : Math.max(...rest), pick = i + rest.indexOf(x)
          row = swapped(row, i, pick)
          yield { at: ['search', 'put'], say: `Place ${i} is a ${rises(i) ? 'valley' : 'top'}. The ${rises(i) ? 'lowest' : 'highest'} plank that is left is ${x}${pick === i ? ', and it stands there already.' : `. It changes places with ${row[pick]}.`}`, vars: { i, pick }, row: { cells: row, tone: { now: [i], good: range(0, i), ...(pick !== i && { pair: [pick] }) } } }
        }
        yield { at: 'end', say: n > 1 ? 'One plank is left, and it takes the last place. The wave is ready.' : 'The row stays as it is.', vars: {}, row: { cells: row, tone: { good: range(0, n) } } }
        return row
      },
      code: {
        python: `
def order_in_waves(planks):
    row = list(planks)                           #@ begin
    for i in range(len(row) - 1):
        rest = range(i, len(row))
        choose = min if i % 2 == 0 else max
        pick = choose(rest, key=lambda p: row[p])   #@ search
        row[i], row[pick] = row[pick], row[i]    #@ put
    return row                                   #@ end
`,
        js: `
function orderInWaves(planks) {
  const row = [...planks];                       //@ begin
  for (let i = 0; i < row.length - 1; i++) {
    const valley = i % 2 === 0;
    let pick = i;
    for (let p = i + 1; p < row.length; p++) {
      if (valley ? row[p] < row[pick] : row[p] > row[pick]) pick = p;   //@ search
    }
    [row[i], row[pick]] = [row[pick], row[i]];   //@ put
  }
  return row;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] orderInWaves(int[] planks) {
    int[] row = planks.clone();                  //@ begin
    for (int i = 0; i < row.length - 1; i++) {
      boolean valley = i % 2 == 0;
      int pick = i;
      for (int p = i + 1; p < row.length; p++) {
        if (valley ? row[p] < row[pick] : row[p] > row[pick]) pick = p;   //@ search
      }
      int plank = row[i];
      row[i] = row[pick];                        //@ put
      row[pick] = plank;                         //@ put
    }
    return row;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> orderInWaves(vector<int> row) {
  int n = row.size();                            //@ begin
  for (int i = 0; i < n - 1; i++) {
    bool valley = i % 2 == 0;
    int pick = i;
    for (int p = i + 1; p < n; p++) {
      if (valley ? row[p] < row[pick] : row[p] > row[pick]) pick = p;   //@ search
    }
    swap(row[i], row[pick]);                     //@ put
  }
  return row;                                    //@ end
}
`,
      },
    },
    {
      id: 'sort-and-swap-pairs',
      name: 'Sort, then swap every second pair',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sorting takes nearly all of the time, about 800,000 comparisons for 50,000 planks. After it there are n / 2 swaps without any comparison.',
      idea: [
        'In a sorted row every step goes up. Leave the lowest plank where it is. Then take the others in pairs, places 1 and 2, places 3 and 4, and so on, and swap the two in each pair.',
        'Inside a pair the step now goes down. From one pair to the next it still goes up.',
      ],
      right: 'Take four neighbours of the sorted row, a ≤ b ≤ c ≤ d, with b and c in one pair. After the swaps c stands behind a, and c ≥ a, so this step goes up. Then b follows, and b ≤ c, so it goes down. In the next pair the larger one comes first, and it is at least as large as b, so it goes up again.',
      use: 'When the list is sorted anyway, or when a short program is wanted that needs little thought.',
      views: { row: { type: 'row', label: 'planks', bars: true } },
      *steps({ planks }) {
        const n = planks.length
        let row = [...planks].sort((a, b) => a - b)
        yield { at: 'sort', say: n > 1 ? 'Sort the planks. Now every step goes up, also those that should go down.' : 'One plank is sorted already.', vars: {}, row: { cells: row } }
        for (let i = 1; i + 1 < n; i += 2) {
          row = swapped(row, i, i + 1)
          const flat = row[i] === row[i + 1]
          yield { at: 'swap', say: `Swap places ${i} and ${i + 1}. ${flat ? `Both are ${row[i]}, so nothing changes, and equal is allowed.` : `Now it goes from ${row[i - 1]} up to ${row[i]} and down to ${row[i + 1]}.`}`, vars: { i }, row: { cells: row, span: { pair: [i, i + 1] }, tone: { now: [i], pair: [i + 1], good: range(0, i) } } }
        }
        yield { at: 'end', say: n > 1 && n % 2 === 0 ? `${row[n - 1]}, the highest plank, has no partner. It stays at the end, which is a top.` : 'All pairs are done, the wave is ready.', vars: {}, row: { cells: row, tone: { good: range(0, n) } } }
        return row
      },
      code: {
        python: `
def order_in_waves(planks):
    row = sorted(planks)                         #@ sort
    for i in range(1, len(row) - 1, 2):
        row[i], row[i + 1] = row[i + 1], row[i]  #@ swap
    return row                                   #@ end
`,
        js: `
function orderInWaves(planks) {
  const row = [...planks].sort((a, b) => a - b); //@ sort
  for (let i = 1; i + 1 < row.length; i += 2) {
    [row[i], row[i + 1]] = [row[i + 1], row[i]]; //@ swap
  }
  return row;                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] orderInWaves(int[] planks) {
    int[] row = planks.clone();
    Arrays.sort(row);                            //@ sort
    for (int i = 1; i + 1 < row.length; i += 2) {
      int plank = row[i];
      row[i] = row[i + 1];                       //@ swap
      row[i + 1] = plank;                        //@ swap
    }
    return row;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> orderInWaves(vector<int> row) {
  sort(row.begin(), row.end());                  //@ sort
  for (size_t i = 1; i + 1 < row.size(); i += 2) {
    swap(row[i], row[i + 1]);                    //@ swap
  }
  return row;                                    //@ end
}
`,
      },
    },
    {
      id: 'swap-wrong-steps',
      name: 'Walk once and swap where a step goes wrong',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each step of the row and at most one swap. It never goes back. The copy of the list in the code is only there to leave the input as it was.',
      idea: [
        'Walk along the row as it is given and look at one step at a time: does it go the way it should? If not, swap its two planks. A step that went down goes up now, and the other way round.',
        'The step before was right already, and the swap has changed one of its ends. But it is not spoiled. It was meant to lead up to a plank, and the swap puts an even higher one there. Or it was meant to lead down, and now an even lower one stands there. So nobody has to go back.',
      ],
      right: 'Say the step from a up to b is right, and the next one should go down but leads from b to a higher c. After the swap the row reads a, c, b. From c down to b is right. And as c is higher than b, and b is not lower than a, the step from a to c goes up. For a step that should go up, the same is true with up and down exchanged. So after each look all steps so far are right.',
      use: 'The best answer: it needs the fewest comparisons, and it also works while the planks arrive one by one.',
      views: { row: { type: 'row', label: 'planks', bars: true } },
      *steps({ planks }) {
        const n = planks.length
        let row = planks
        yield { at: 'begin', say: n > 1 ? 'Take the planks as they are given. The first step should go up.' : 'One plank makes no step. There is nothing to do.', vars: {}, row: { cells: row } }
        for (let i = 0; i < n - 1; i++) {
          const a = row[i], b = row[i + 1], way = rises(i) ? 'up' : 'down', other = rises(i) ? 'down' : 'up'
          if (!wrongStep(row, i)) { yield { at: 'look', say: a === b ? `From ${a} to ${b} should go ${way}. Equal is allowed, so leave it.` : `From ${a} to ${b} should go ${way}, and it does. Leave it.`, vars: { i }, row: { cells: row, tone: { good: range(0, i), now: [i, i + 1] } } }; continue }
          yield { at: 'look', say: `From ${a} to ${b} should go ${way}, but it goes ${other}.`, vars: { i }, row: { cells: row, tone: { good: range(0, i), bad: [i, i + 1] } } }
          row = swapped(row, i, i + 1)
          yield { at: 'swap', say: `Swap them. ${i ? `The step before led ${other} to ${a}. Now it leads ${other} to ${b}, which is even ${rises(i) ? 'lower' : 'higher'}, so it is still right.` : `Now it goes from ${b} up to ${a}.`}`, vars: { i }, row: { cells: row, tone: { good: range(0, i), now: [i, i + 1] } } }
        }
        yield { at: 'end', say: 'The end is reached, and every step goes the right way.', vars: {}, row: { cells: row, tone: { good: range(0, n) } } }
        return row
      },
      code: {
        python: `
def order_in_waves(planks):
    row = list(planks)                           #@ begin
    for i in range(len(row) - 1):
        up = i % 2 == 0
        a, b = row[i], row[i + 1]
        if (a > b) if up else (a < b):           #@ look
            row[i], row[i + 1] = b, a            #@ swap
    return row                                   #@ end
`,
        js: `
function orderInWaves(planks) {
  const row = [...planks];                       //@ begin
  for (let i = 0; i + 1 < row.length; i++) {
    const up = i % 2 === 0, a = row[i], b = row[i + 1];
    if (up ? a > b : a < b) {                    //@ look
      [row[i], row[i + 1]] = [b, a];             //@ swap
    }
  }
  return row;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] orderInWaves(int[] planks) {
    int[] row = planks.clone();                  //@ begin
    for (int i = 0; i + 1 < row.length; i++) {
      boolean up = i % 2 == 0;
      int a = row[i], b = row[i + 1];
      if (up ? a > b : a < b) {                  //@ look
        row[i] = b;                              //@ swap
        row[i + 1] = a;                          //@ swap
      }
    }
    return row;                                  //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> orderInWaves(vector<int> row) {
  int n = row.size();                            //@ begin
  for (int i = 0; i + 1 < n; i++) {
    bool up = i % 2 == 0;
    if (up ? row[i] > row[i + 1] : row[i] < row[i + 1]) {   //@ look
      swap(row[i], row[i + 1]);                  //@ swap
    }
  }
  return row;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts only the steps up in order',
      js: `
function orderInWaves(planks) {
  const row = [...planks];
  for (let i = 0; i + 1 < row.length; i += 2) if (row[i] > row[i + 1]) [row[i], row[i + 1]] = [row[i + 1], row[i]];
  return row;
}
`,
    },
    {
      name: 'Begins with a step down',
      js: `
function orderInWaves(planks) {
  const row = [...planks];
  for (let i = 0; i + 1 < row.length; i++) if (i % 2 ? row[i] > row[i + 1] : row[i] < row[i + 1]) [row[i], row[i + 1]] = [row[i + 1], row[i]];
  return row;
}
`,
    },
    {
      name: 'Skips the next step after a swap',
      js: `
function orderInWaves(planks) {
  const row = [...planks];
  for (let i = 0; i + 1 < row.length; i++) if (i % 2 ? row[i] < row[i + 1] : row[i] > row[i + 1]) { [row[i], row[i + 1]] = [row[i + 1], row[i]]; i++; }
  return row;
}
`,
    },
    {
      name: 'Loses planks of the same height',
      js: `
function orderInWaves(planks) {
  const row = [...new Set(planks)].sort((a, b) => a - b);
  for (let i = 1; i + 1 < row.length; i += 2) [row[i], row[i + 1]] = [row[i + 1], row[i]];
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the pairs and not between them', text: 'If only places 0 and 1, places 2 and 3 and so on are compared, all steps up are right. But the steps down lie between the pairs, and nobody has looked at them.', wrong: 'Puts only the steps up in order', shows: { planks: [1, 3, 5, 7] } },
    { title: 'Beginning in the wrong direction', text: 'The task says that the first step goes up. A wave that begins at the top is just as nice, but it is not what was asked for. Try the rule with two planks.', wrong: 'Begins with a step down', shows: { planks: [1, 2] } },
    { title: 'Taking a swap for two finished steps', text: 'After a swap this step is right, and the one before still is. The step behind it is another matter: its first plank is new. It has to be looked at like every other one.', wrong: 'Skips the next step after a swap', shows: { planks: [5, 3, 8] } },
    { title: 'Dropping equal heights', text: 'A set keeps each height only once. Then planks are missing from the fence.', wrong: 'Loses planks of the same height', shows: { planks: [2, 2, 1] } },
  ],
  questions: [
    { q: 'Why is this quicker than sorting?', a: 'A sorted list says for any two planks which one is lower. A wave says that only for neighbours. So little has to be known that one comparison for each step is enough.' },
    { q: 'What if equal neighbours are not allowed?', a: 'Then it is a harder problem, and for 5, 5, 5 there is no answer. Sort, and put the lower half into the valleys and the higher half onto the tops, both from high to low. So the middle values, which may be equal, end up far apart.' },
    { q: 'Can the planks be put up while they are still being delivered?', a: 'With the single walk, yes. Only the last plank of the row can still change. All planks before it are final, so keep one in your hand and put up the others.' },
    { q: 'Do all three ways give the same fence?', a: 'No. The first one begins with the highest wave, and no step after it is higher than the one before. The second one makes small waves on a rising row. The third one mostly stays closest to the given order.' },
  ],
  related: ['three-simple-ways-to-sort', 'find-a-peak', 'sort-by-flipping-the-front'],
}
