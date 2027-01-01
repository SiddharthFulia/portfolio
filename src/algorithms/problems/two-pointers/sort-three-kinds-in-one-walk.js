const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAME = ['glass', 'paper', 'metal']
const boxes = (n) => `${n} ${n === 1 ? 'box' : 'boxes'}`

export default {
  rank: 196,
  title: 'Sort three kinds of values in one walk',
  known: ['Dutch national flag'],
  also: ['sort colors', 'sort zeros, ones and twos', 'three-way partition'],
  level: 'medium',
  sections: ['arrays', 'sorting'],
  tags: ['two pointers', 'sorting', 'counting'],
  topics: ['arrays', 'sorting'],
  about: 'A list holds nothing but the values 0, 1 and 2. Bring it into order in the list itself, best in a single walk.',

  task: [
    'On a belt at a recycling yard stand boxes of three kinds: 0 is glass, 1 is paper and 2 is metal. The list `belt` says which kind stands at which place.',
    'Bring the boxes into order: all glass first, then all paper, then all metal. Change the list itself and return it. Some kinds may be missing.',
    'It can be done in one walk over the belt and without a second list. The tests look only at the order in the end.',
  ],
  call: {
    name: 'sortBelt',
    takes: { belt: { type: 'int[]', label: 'Belt', min: 0, max: 2, least: 1, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { belt: [1, 2, 0, 2, 1, 0, 0, 1] }, out: [0, 0, 0, 1, 1, 1, 2, 2], why: 'Three boxes of glass, three of paper and two of metal, each kind together.' },
    { in: { belt: [2, 0, 2, 0] }, out: [0, 0, 2, 2], why: 'There is no paper here. Glass and metal then stand next to each other.' },
    { in: { belt: [2, 2, 1, 1, 0] }, out: [0, 1, 1, 2, 2], why: 'The one box of glass has to get past all the others.' },
  ],
  limits: [
    { is: '1 to 100,000 boxes', so: 'A usual sorting method takes about 17 looks at each box. With only three kinds, one or two looks are enough.' },
    { is: 'Each value is 0, 1 or 2', so: 'This is why the task is easier than sorting in general: a box already tells you which part of the belt it belongs to.' },
  ],
  hints: [
    'If you knew how many boxes there are of each kind, how would you write the finished belt?',
    'You want to do it by swapping, in one walk. Which box do you know the final end of the belt for, even before you have seen the others?',
    'Let the finished glass grow from the front and the finished metal from the back, and swap each box you meet to its side. What do you know about the box that comes back from the swap?',
  ],
  asks: {
    views: { belt: { type: 'row', label: 'belt' } },
    *steps({ belt }) {
      const draw = (say, cells, tone = {}, span = {}) => ({ say, belt: { cells, tone, span } })
      const sorted = [...belt].sort((a, b) => a - b)
      yield draw('Eight boxes on a belt, in any order. Glass is 0, paper is 1, metal is 2.', belt)
      yield draw('All boxes of the same kind have to stand together. This is not enough yet, because metal comes before paper.', [0, 0, 0, 2, 2, 1, 1, 1], { bad: range(3, 8) })
      yield draw('First glass, then paper, then metal. That is the order that is asked for.', sorted, { good: range(0, 8) }, { glass: [0, 2], paper: [3, 5], metal: [6, 7] })
      yield draw('No box may get lost or be added: there are still three 0s, three 1s and two 2s. Return the same list in its new order.', sorted, {}, { glass: [0, 2], paper: [3, 5], metal: [6, 7] })
    },
  },
  cases: [
    { name: 'One box', in: { belt: [1] } },
    { name: 'Only metal', in: { belt: [2, 2, 2] } },
    { name: 'In order already', in: { belt: [0, 0, 1, 2, 2] } },
    { name: 'In the opposite order', in: { belt: [2, 2, 1, 1, 0, 0] } },
    { name: 'Two boxes to swap', in: { belt: [1, 0] } },
    { name: 'No glass', in: { belt: [2, 1, 2, 1, 1] } },
    { name: 'No metal', in: { belt: [1, 0, 1, 1, 0] } },
    { name: 'Glass comes back from the end', in: { belt: [1, 2, 1, 0] } },
    { name: 'Metal comes back from the end', in: { belt: [2, 0, 1, 2, 2] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    const [glass, paper] = r.pick([[0.33, 0.66], [0.33, 0.66], [0.1, 0.5], [0.5, 0.9]])
    return { belt: r.list(n, () => { const x = r.int(0, 99) / 100; return x < glass ? 0 : x < paper ? 1 : 2 }) }
  },
  worst: (n) => ({ belt: range(0, n).map((i) => 2 - Math.floor((3 * i) / n)) }),

  approaches: [
    {
      id: 'count-and-write',
      name: 'Count the kinds, then write the list anew',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk to count and a second one to write. Three counters are enough, however long the belt is.',
      idea: ['Walk along the belt and count how many boxes there are of each kind.', 'With the three numbers the finished belt is known. Write as many 0s as were counted, then the 1s, then the 2s, over what stood there before.'],
      right: 'Boxes of the same kind cannot be told apart, so a belt in order is fully described by three numbers. Each box was counted once, and exactly as many values are written as were counted. So nothing gets lost, and the order is right because the kinds are written one after the other.',
      use: 'When the values are nothing but their kind. If a box also has a name or a weight, writing it anew would lose that. Then boxes have to be moved, as in the next two ways.',
      views: { belt: { type: 'row', label: 'belt' }, counts: { type: 'map', label: 'counts: kind → boxes' } },
      *steps({ belt }) {
        const counts = [0, 0, 0], pairs = () => counts.map((n, kind) => [kind, n])
        yield { at: 'begin', say: 'Wanted is glass, then paper, then metal. Boxes of one kind are alike, so three counts are all we need. They begin with 0.', vars: {}, belt: { cells: belt }, counts: { pairs: pairs() } }
        for (let i = 0; i < belt.length; i++) {
          counts[belt[i]]++
          yield { at: 'count', say: `Place ${i} is ${NAME[belt[i]]}. That makes ${boxes(counts[belt[i]])} of kind ${belt[i]}.`, vars: { i }, belt: { cells: belt, at: { i }, tone: { now: [i], gone: range(0, i) } }, counts: { pairs: pairs(), tone: { now: [belt[i]] } } }
        }
        let i = 0
        for (let kind = 0; kind < 3; kind++) {
          const from = i
          for (let n = 0; n < counts[kind]; n++) belt[i++] = kind
          yield { at: 'write', say: counts[kind] ? counts[kind] === 1 ? `Write a single ${kind}, at place ${from}.` : `Write ${counts[kind]} times a ${kind}, from place ${from} on.` : `There is no ${NAME[kind]}, so no ${kind} is written.`, vars: { kind, i }, belt: { cells: belt, tone: { kept: range(0, from), good: range(from, i) } }, counts: { pairs: pairs(), tone: { good: [kind] } } }
        }
        yield { at: 'end', say: 'All places are written anew. The belt is in order.', vars: {}, belt: { cells: belt, tone: { kept: range(0, belt.length) } }, counts: { pairs: pairs() } }
        return belt
      },
      code: {
        python: `
def sort_belt(belt):
    counts = [0, 0, 0]                       #@ begin
    for box in belt:
        counts[box] += 1                     #@ count
    i = 0
    for kind in range(3):
        for _ in range(counts[kind]):        #@ write
            belt[i] = kind                   #@ write
            i += 1
    return belt                              #@ end
`,
        js: `
function sortBelt(belt) {
  const counts = [0, 0, 0];                      //@ begin
  for (const box of belt) counts[box]++;         //@ count
  let i = 0;
  for (let kind = 0; kind < 3; kind++) {
    for (let n = 0; n < counts[kind]; n++) {     //@ write
      belt[i] = kind;                            //@ write
      i++;
    }
  }
  return belt;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] sortBelt(int[] belt) {
    int[] counts = new int[3];                   //@ begin
    for (int box : belt) counts[box]++;          //@ count
    int i = 0;
    for (int kind = 0; kind < 3; kind++) {
      for (int n = 0; n < counts[kind]; n++) {   //@ write
        belt[i] = kind;                          //@ write
        i++;
      }
    }
    return belt;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& sortBelt(vector<int>& belt) {
  int counts[3] = {};                            //@ begin
  for (int box : belt) counts[box]++;            //@ count
  int i = 0;
  for (int kind = 0; kind < 3; kind++) {
    for (int n = 0; n < counts[kind]; n++) {     //@ write
      belt[i] = kind;                            //@ write
      i++;
    }
  }
  return belt;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-kind-per-round',
      name: 'Swap one kind to the front in each round',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two rounds, each at most one walk over the belt. Every find costs one swap.',
      idea: ['In the first round collect the glass. Keep the place where the next box of glass belongs, at first place 0. Walk along the belt, and swap each 0 to that place, which then moves on by one.', 'The second round does the same with paper. It begins behind the glass. What is left at the end can only be metal.'],
      right: 'During a round everything before `place` is finished. The walk never goes back and passes every box behind it, so no box of the wanted kind is overlooked. After two rounds glass and paper stand in front in the right order, and for the third kind there is only the rest of the belt.',
      use: 'Easy to get right, and it works for any small number of kinds: one round for each kind but the last.',
      views: { belt: { type: 'row', label: 'belt' } },
      *steps({ belt }) {
        const n = belt.length
        let place = 0
        for (let kind = 0; kind < 2; kind++) {
          const from = place
          yield { at: 'round', say: place < n ? `Round ${kind + 1} collects ${NAME[kind]}, the ${kind}s. The first one belongs at place ${place}.` : `Round ${kind + 1} would collect ${NAME[kind]}, but every place is taken already.`, vars: { kind, place }, belt: { cells: belt, at: { place }, tone: { kept: range(0, place) } } }
          for (let i = from; i < n; i++) {
            const box = belt[i], other = belt[place]
            if (box !== kind) {
              yield { at: 'look', say: `Place ${i} is ${NAME[box]}, a ${box}. Not wanted in this round, go on.`, vars: { kind, place, i }, belt: { cells: belt, at: { place, i }, tone: { kept: range(0, place), bad: [i] } } }
              continue
            }
            belt[i] = other
            belt[place] = kind
            const spot = place++
            yield { at: ['look', 'swap'], say: i === spot ? `Place ${i} is ${NAME[box]}, and it stands right already. The next one belongs at place ${place}.` : `Place ${i} is ${NAME[box]}. Swap it with the ${other} at place ${spot}. The next one belongs at place ${place}.`, vars: { kind, place, i }, belt: { cells: belt, at: { place, i }, tone: { kept: range(0, spot), good: [spot], ...(i === spot ? {} : { pair: [i] }) } } }
          }
        }
        yield { at: 'end', say: place < n ? `From place ${place} on there is nothing left but metal. The belt is in order.` : 'There is no metal, and the belt is in order.', vars: { place }, belt: { cells: belt, tone: { kept: range(0, n) } } }
        return belt
      },
      code: {
        python: `
def sort_belt(belt):
    place = 0
    for kind in (0, 1):                                      #@ round
        for i in range(place, len(belt)):
            if belt[i] == kind:                              #@ look
                belt[i], belt[place] = belt[place], belt[i]  #@ swap
                place += 1                                   #@ swap
    return belt                                              #@ end
`,
        js: `
function sortBelt(belt) {
  let place = 0;
  for (let kind = 0; kind < 2; kind++) {             //@ round
    for (let i = place; i < belt.length; i++) {
      if (belt[i] === kind) {                        //@ look
        [belt[i], belt[place]] = [belt[place], belt[i]];   //@ swap
        place++;                                     //@ swap
      }
    }
  }
  return belt;                                       //@ end
}
`,
        java: `
class Solution {
  static int[] sortBelt(int[] belt) {
    int place = 0;
    for (int kind = 0; kind < 2; kind++) {           //@ round
      for (int i = place; i < belt.length; i++) {
        if (belt[i] == kind) {                       //@ look
          int box = belt[i];                         //@ swap
          belt[i] = belt[place];                     //@ swap
          belt[place] = box;                         //@ swap
          place++;                                   //@ swap
        }
      }
    }
    return belt;                                     //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int>& sortBelt(vector<int>& belt) {
  int n = belt.size(), place = 0;
  for (int kind = 0; kind < 2; kind++) {             //@ round
    for (int i = place; i < n; i++) {
      if (belt[i] == kind) {                         //@ look
        swap(belt[i], belt[place]);                  //@ swap
        place++;                                     //@ swap
      }
    }
  }
  return belt;                                       //@ end
}
`,
      },
    },
    {
      id: 'three-parts',
      name: 'Grow both ends in a single walk',
      time: 'O(n)', space: 'O(1)',
      cost: 'After each step one box less is unknown, so there are at most n steps with one swap each. Three places are remembered.',
      idea: [
        'Let the finished glass grow from the front and the finished metal from the back. Behind the glass the paper gathers by itself. Between paper and metal lies what has not been looked at.',
        '`i` stands on the first unknown box. If it is glass, swap it to `low`, the first place behind the glass. If it is metal, swap it to `high`, the last place before the metal. If it is paper, leave it.',
        'After a swap with `high`, stay where you are. The box that comes from there has not been looked at yet.',
      ],
      right: 'At every moment there are four parts: glass before `low`, paper from there up to `i`, then the unknown boxes up to `high`, then metal. Each step puts one unknown box into its part and keeps this picture true. From `low` only paper can come back, or the box itself, so `i` may move on. When nothing is unknown any more, the three parts are the sorted belt.',
      use: 'When boxes have to be moved and not written anew, or when one walk is all you get. Quicksort uses it too, to split a list into smaller, equal and larger values.',
      views: { belt: { type: 'row', label: 'belt' } },
      *steps({ belt }) {
        const n = belt.length
        let low = 0, i = 0, high = n - 1
        const parts = (l, m, h) => ({ glass: [0, l - 1], paper: [l, m - 1], metal: [h + 1, n - 1] })
        const draw = (at, say, tone, vars = { low, i, high }) => ({ at, say, vars, belt: { cells: belt, at: { low: Math.min(low, n), i, high: high < 0 ? null : high }, span: parts(low, i, high), tone } })
        yield draw('begin', `Glass will gather in front of low, metal behind high, and paper between them. All ${boxes(n)} are still unknown.`, {})
        while (i <= high) {
          const box = belt[i]
          if (box === 0) {
            const from = i, to = low, other = belt[to]
            belt[from] = other
            belt[to] = 0
            low++
            i++
            yield draw('glass', from === to ? `Place ${from} is glass, and no paper stands before it. It is right where it is, so low and i both move on.` : `Place ${from} is glass. Swap it with the first paper, at place ${to}. We know that box, so low and i both move on.`, { good: [to], ...(from === to ? {} : { pair: [from] }) })
          } else if (box === 2) {
            const from = i, to = high, other = belt[to]
            belt[from] = other
            belt[to] = 2
            high--
            yield draw('metal', from === to ? `Place ${from} is metal, and it is the last unknown box. It may stay, only high moves down.` : `Place ${from} is metal. Swap it with place ${to}. What came back, a ${other}, is unknown, so i stays and only high moves.`, { good: [to], ...(from === to ? {} : { now: [from] }) })
          } else {
            i++
            yield draw('paper', `Place ${i - 1} is paper. It belongs in the middle, so it stays, and i moves on.`, { good: [i - 1] })
          }
        }
        yield { at: 'end', say: 'i has passed high, so no box is unknown any more. The three parts are the sorted belt.', vars: { low, i, high }, belt: { cells: belt, span: parts(low, i, high), tone: { kept: range(0, n) } } }
        return belt
      },
      code: {
        python: `
def sort_belt(belt):
    low, i, high = 0, 0, len(belt) - 1                     #@ begin
    while i <= high:
        if belt[i] == 0:                                   #@ glass
            belt[i], belt[low] = belt[low], belt[i]        #@ glass
            low += 1                                       #@ glass
            i += 1                                         #@ glass
        elif belt[i] == 2:                                 #@ metal
            belt[i], belt[high] = belt[high], belt[i]      #@ metal
            high -= 1                                      #@ metal
        else:
            i += 1                                         #@ paper
    return belt                                            #@ end
`,
        js: `
function sortBelt(belt) {
  let low = 0, i = 0, high = belt.length - 1;       //@ begin
  while (i <= high) {
    if (belt[i] === 0) {                            //@ glass
      [belt[i], belt[low]] = [belt[low], belt[i]];  //@ glass
      low++;                                        //@ glass
      i++;                                          //@ glass
    } else if (belt[i] === 2) {                     //@ metal
      [belt[i], belt[high]] = [belt[high], belt[i]];   //@ metal
      high--;                                       //@ metal
    } else {
      i++;                                          //@ paper
    }
  }
  return belt;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] sortBelt(int[] belt) {
    int low = 0, i = 0, high = belt.length - 1;     //@ begin
    while (i <= high) {
      if (belt[i] == 0) {                           //@ glass
        swap(belt, i, low);                         //@ glass
        low++;                                      //@ glass
        i++;                                        //@ glass
      } else if (belt[i] == 2) {                    //@ metal
        swap(belt, i, high);                        //@ metal
        high--;                                     //@ metal
      } else {
        i++;                                        //@ paper
      }
    }
    return belt;                                    //@ end
  }

  static void swap(int[] belt, int a, int b) {
    int box = belt[a];
    belt[a] = belt[b];
    belt[b] = box;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int>& sortBelt(vector<int>& belt) {
  int low = 0, i = 0, high = (int)belt.size() - 1;  //@ begin
  while (i <= high) {
    if (belt[i] == 0) {                             //@ glass
      swap(belt[i], belt[low]);                     //@ glass
      low++;                                        //@ glass
      i++;                                          //@ glass
    } else if (belt[i] == 2) {                      //@ metal
      swap(belt[i], belt[high]);                    //@ metal
      high--;                                       //@ metal
    } else {
      i++;                                          //@ paper
    }
  }
  return belt;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves on after a swap with the back',
      js: `
function sortBelt(belt) {
  let low = 0, high = belt.length - 1;
  for (let i = 0; i <= high; i++) {
    if (belt[i] === 0) { belt[i] = belt[low]; belt[low] = 0; low++; }
    else if (belt[i] === 2) { belt[i] = belt[high]; belt[high] = 2; high--; }
  }
  return belt;
}
`,
    },
    {
      name: 'Stops before the last unknown box was looked at',
      js: `
function sortBelt(belt) {
  let low = 0, i = 0, high = belt.length - 1;
  while (i < high) {
    if (belt[i] === 0) { belt[i] = belt[low]; belt[low] = 0; low++; i++; }
    else if (belt[i] === 2) { belt[i] = belt[high]; belt[high] = 2; high--; }
    else i++;
  }
  return belt;
}
`,
    },
    {
      name: 'Takes the number of 1s for the place where they end',
      js: `
function sortBelt(belt) {
  const counts = [0, 0, 0];
  for (const box of belt) counts[box]++;
  return belt.map((_, i) => (i < counts[0] ? 0 : i < counts[1] ? 1 : 2));
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving a box from the back unseen', text: 'After a swap with `high` the box at `i` is a new one, and it can be of any kind. If `i` moves on, a 0 may stay behind in the middle.', wrong: 'Moves on after a swap with the back', shows: { belt: [1, 2, 2, 0] } },
    { title: 'Ending one step too early', text: 'When `i` and `high` meet, one box is still unknown. The loop has to run while `i <= high`, or this last one stays where it is, right or wrong.', wrong: 'Stops before the last unknown box was looked at', shows: { belt: [1, 0] } },
    { title: 'Mixing up a number with a place', text: 'If there are two 0s and three 1s, the 1s end before place 5 and not before place 3. Add the counters up as you go.', wrong: 'Takes the number of 1s for the place where they end', shows: { belt: [0, 1] } },
    { title: 'Swapping the middle as well', text: 'A 1 needs no swap. It ends up in the middle because the others are taken away from both sides. Extra rules for the 1 only bring new mistakes.' },
  ],
  questions: [
    { q: 'Why not call the sort function of the language?', a: 'The result is right, and for a short list nobody would notice. But even with only three kinds, the sort functions of Python and JavaScript compare about 5 times for each of 100,000 values. Here one or two looks at each box are enough.' },
    { q: 'Where does the name Dutch national flag come from?', a: 'Edsger Dijkstra, a computer scientist from the Netherlands, described the task with three colours, those of the flag of his country: red, white and blue.' },
    { q: 'Is counting not better, when it is as fast and shorter?', a: 'For plain numbers it is a good way. It fails when a value carries more than its kind, for example records that are to be split by one field. Those have to be moved, not written anew.' },
    { q: 'Do boxes of the same kind keep their order?', a: 'No. A swap can carry a box far back, past others of its kind. If their order matters, write the kinds one after the other into a second list.' },
    { q: 'Can one walk handle four kinds?', a: 'Not with these three places. You can split twice, or go through once for each kind but the last. Counting works for any small number of kinds.' },
  ],
  related: ['move-zeros-to-the-end', 'sort-small-numbers-by-counting', 'quicksort'],
}
