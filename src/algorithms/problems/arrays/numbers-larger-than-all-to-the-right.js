const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => list.join(', ').replace(/, ([^,]*)$/, ' and $1')

export default {
  rank: 671,
  title: 'Numbers larger than everything to their right',
  known: ['leaders of an array'],
  also: ['leaders in an array', 'array leaders', 'elements greater than all elements to the right'],
  level: 'easy',
  sections: ['stacks-and-queues'],
  tags: ['stack', 'monotonic stack'],
  topics: ['arrays', 'stacks'],
  about: 'List all numbers that are larger than every number behind them, and see why it helps to begin at the end.',

  task: [
    'Towers of toy blocks stand in a row. `towers[i]` is the number of blocks of tower `i`. To the right of the row stands a lamp. Its light comes in level from the right side, at every height.',
    'The top block of a tower is lit if every tower between it and the lamp is lower. A tower of the same height takes the light away as well. The last tower stands right in front of the lamp, so its top is always lit.',
    'Return the heights of all towers whose top is lit, in the order from left to right.',
  ],
  call: {
    name: 'litTowers',
    takes: { towers: { type: 'int[]', label: 'Blocks per tower', min: 1, max: 1000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { towers: [6, 9, 4, 1, 7, 7, 2, 5] }, out: [9, 7, 5], why: 'The 9 looks over all the others. Of the two 7s only the right one is lit, because it takes the light from the left one. The 5 stands next to the lamp.' },
    { in: { towers: [2, 5, 8] }, out: [8], why: 'The last tower is the highest, and all others stand in its shadow.' },
    { in: { towers: [8, 5, 2] }, out: [8, 5, 2], why: 'The same towers the other way round. Now each one looks over those in front of it.' },
    { in: { towers: [4, 4, 4] }, out: [4], why: 'At the same height only the one nearest to the lamp gets light.' },
  ],
  limits: [
    { is: '1 to 100,000 towers', so: 'If the towers get lower towards the lamp, comparing each with all behind it takes 5 billion steps.' },
    { is: 'Each height between 1 and 1,000,000', so: 'No tower has height 0. So 0 is a safe start for “the highest so far”.' },
  ],
  hints: [
    'Which tower can you decide at once, without looking at any other? And which one after that?',
    'A tower does not have to be compared with every tower to its right. One of them is enough. Which one?',
    'Begin at the lamp and walk to the left. Carry the height of the highest tower you have passed. A tower is lit exactly when it is higher than that.',
  ],
  asks: {
    views: { towers: { type: 'row', label: 'towers, the lamp is on the right', bars: true } },
    *steps({ towers }) {
      const draw = (say, tone = {}) => ({ say, towers: { cells: towers, tone } })
      yield draw('Eight towers of blocks. The lamp stands on the right and shines to the left.')
      yield draw('The last tower, the 5, has nothing in front of it. Its top is lit.', { good: [7] })
      yield draw('The 2 stands behind the 5, seen from the lamp. No light reaches its top.', { bad: [6], pair: [7] })
      yield draw('The right 7 is higher than the 2 and the 5. It is lit.', { good: [5], kept: [6, 7] })
      yield draw('The left 7 is just as high as the 7 in front of it. That one takes the light, so it does not count.', { bad: [4], pair: [5] })
      yield draw('The 4 is higher than its neighbour, but the 7s are higher still. It stays dark.', { bad: [2], pair: [4, 5] })
      yield draw('The answer lists the heights that are lit, from left to right: 9, 7, 5.', { good: [1, 5, 7] })
    },
  },
  hidden: [
    { name: 'One tower', in: { towers: [3] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two of the same height', in: { towers: [6, 6] }, breaks: 'Code that lets a tower of the same height through.', catches: ['Lets a tower of the same height through'] },
    { name: 'The highest one comes last', in: { towers: [7, 3, 5, 1, 9] }, breaks: 'Code that compares each tower only with the next one.', catches: ['Compares each tower only with the next one', 'Carries the highest tower from the wrong side'] },
    { name: 'The highest one comes first', in: { towers: [9, 1, 5, 3, 7] }, breaks: 'Code that forgets to turn the answer round.', catches: ['Compares each tower only with the next one', 'Forgets to turn the answer round', 'Carries the highest tower from the wrong side'] },
    { name: 'Higher than the neighbour, not than all', in: { towers: [5, 4, 8, 6, 7] }, breaks: 'Code that carries the highest tower from the wrong side.', catches: ['Compares each tower only with the next one', 'Forgets to turn the answer round', 'Carries the highest tower from the wrong side'] },
    { name: 'Equal towers far apart', in: { towers: [6, 1, 2, 6, 1] }, breaks: 'Code that lets a tower of the same height through, or that compares each tower only with the next one.', catches: ['Compares each tower only with the next one', 'Lets a tower of the same height through', 'Forgets to turn the answer round', 'Carries the highest tower from the wrong side'] },
    { name: 'Two digits against one', in: { towers: [9, 10, 8, 100, 20, 3] }, breaks: 'Code that forgets to turn the answer round, or that carries the highest tower from the wrong side.', catches: ['Compares each tower only with the next one', 'Forgets to turn the answer round', 'Carries the highest tower from the wrong side'] },
    { name: 'The largest height', in: { towers: [1000000, 1, 1000000, 999999] }, breaks: 'Code that lets a tower of the same height through, or that compares each tower only with the next one.', catches: ['Compares each tower only with the next one', 'Lets a tower of the same height through', 'Forgets to turn the answer round', 'Carries the highest tower from the wrong side'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that forgets to turn the answer round, or that carries the highest tower from the wrong side.', catches: ['Compares each tower only with the next one', 'Forgets to turn the answer round', 'Carries the highest tower from the wrong side'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Look towards the lamp from each tower” runs out of time here in some languages.', catches: ['look-from-each-tower: js, python, cpp', 'Forgets to turn the answer round', 'Carries the highest tower from the wrong side'], near: ['look-from-each-tower: java'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ towers: n > 9 ? r.ints(n, 1, 1000000) : r.ints(n, 1, 9) }),
  worst: (n) => ({ towers: range(0, n).map((i) => n - i) }),

  approaches: [
    {
      id: 'look-from-each-tower',
      name: 'Look towards the lamp from each tower',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each tower you look at the ones in front of it until one is high enough to block the light. If the row gets lower and lower, you always look to the end.',
      idea: 'Stand on the first tower and look to the right. If you meet a tower that is at least as high, the light is blocked, and you need not look further. If you reach the end, the tower is lit. Then climb the next one.',
      right: 'This is the rule of the task, word for word. Each tower is compared with every tower in front of it, or with enough of them to be sure that it is dark.',
      use: 'For short rows, or to check the answers of a faster way.',
      views: { towers: { type: 'row', label: 'towers, the lamp is on the right', bars: true }, lit: { type: 'items', label: 'lit' } },
      *steps({ towers }) {
        const n = towers.length, lit = [], places = []
        yield { at: 'begin', say: 'No tower has been looked at yet.', vars: {}, towers: { cells: towers }, lit: { cells: [] } }
        for (let i = 0; i < n; i++) {
          let j = i + 1
          while (j < n && towers[j] < towers[i]) j++
          const free = j === n
          if (free) { lit.push(towers[i]); places.push(i) }
          const seen = i === n - 1 ? 'Nothing stands between it and the lamp' : j === i + 1 && !free ? `Right in front of it stands ${towers[j] === towers[i] ? 'one of the same height' : `a tower of ${towers[j]}`}` : free ? 'All towers in front of it are lower' : `It looks over ${j - i - 1 === 1 ? 'one tower' : `${j - i - 1} towers`}, then comes ${towers[j] === towers[i] ? 'one of the same height' : `a tower of ${towers[j]}`}`
          yield {
            at: free ? ['look', 'keep'] : 'look',
            say: `Tower ${i}, height ${towers[i]}. ${seen}. ${free ? 'Its top is lit.' : 'No light.'}`,
            vars: { height: towers[i] },
            towers: { cells: towers, tone: { good: places.slice(0, free ? -1 : undefined), kept: range(i + 1, j), pair: free ? [] : [j], [free ? 'now' : 'bad']: [i] } },
            lit: { cells: lit, tone: free ? { now: [lit.length - 1] } : {} },
          }
        }
        yield { at: 'end', say: `Every tower had its look. Lit: ${and(lit)}.`, vars: {}, towers: { cells: towers, tone: { good: places } }, lit: { cells: lit } }
        return lit
      },
      code: {
        python: `
def lit_towers(towers):
    lit = []                                  #@ begin
    for i, height in enumerate(towers):
        j = i + 1
        while j < len(towers) and towers[j] < height:   #@ look
            j += 1
        if j == len(towers):
            lit.append(height)                #@ keep
    return lit                                #@ end
`,
        js: `
function litTowers(towers) {
  const n = towers.length, lit = [];          //@ begin
  for (let i = 0; i < n; i++) {
    let j = i + 1;
    while (j < n && towers[j] < towers[i]) {  //@ look
      j++;
    }
    if (j === n) {
      lit.push(towers[i]);                    //@ keep
    }
  }
  return lit;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] litTowers(int[] towers) {
    int n = towers.length;
    List<Integer> lit = new ArrayList<>();      //@ begin
    for (int i = 0; i < n; i++) {
      int j = i + 1;
      while (j < n && towers[j] < towers[i]) {  //@ look
        j++;
      }
      if (j == n) {
        lit.add(towers[i]);                     //@ keep
      }
    }
    return lit.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> litTowers(const vector<int>& towers) {
  int n = towers.size();
  vector<int> lit;                            //@ begin
  for (int i = 0; i < n; i++) {
    int j = i + 1;
    while (j < n && towers[j] < towers[i]) {  //@ look
      j++;
    }
    if (j == n) {
      lit.push_back(towers[i]);               //@ keep
    }
  }
  return lit;                                 //@ end
}
`,
      },
    },
    {
      id: 'pile-from-the-left',
      name: 'From the left, with a pile of candidates',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each tower goes on the pile once and comes off at most once. If the row gets lower and lower, all of them are on the pile at the end.',
      idea: [
        'Suppose you must read the row from the left, because the towers are built one after the other. Then no tower is ever safe: the next one may be the highest of all and take the light from everybody.',
        'So you have to remember every tower that is lit up to now. Keep them on a pile. When a new tower comes, it blocks all that are not higher than itself. Take them off, then put the new one on top.',
        'The pile gets lower from bottom to top. So the towers that lose their light are always the ones on top, and you can stop at the first that is higher.',
      ],
      right: 'After each tower the pile holds exactly those that are lit if the row ended here. A new tower changes that only for towers that are not higher, and these leave. When the row is through, “lit up to now” means lit.',
      use: 'When the numbers come in one after the other and you cannot begin at the end.',
      views: { towers: { type: 'row', label: 'towers, the lamp is on the right', bars: true }, pile: { type: 'stack', label: 'pile: lit up to now' } },
      *steps({ towers }) {
        const pile = [], places = []
        yield { at: 'begin', say: 'The pile is empty. The towers come one by one, from the left.', vars: {}, towers: { cells: towers }, pile: { cells: [] } }
        for (let i = 0; i < towers.length; i++) {
          const out = []
          while (pile.length && pile.at(-1) <= towers[i]) { out.push(places.pop()); pile.pop() }
          if (out.length) {
            const names = out.map((p) => towers[p])
            yield {
              at: 'drop', say: `A tower of ${towers[i]} comes. It takes the light from the ${and(names)}, so ${names.length === 1 ? 'that one leaves' : 'these leave'} the pile.${pile.length ? ` The ${pile.at(-1)} is higher and stays.` : ''}`,
              vars: { height: towers[i] },
              towers: { cells: towers, tone: { gone: range(0, i).filter((p) => !places.includes(p) && !out.includes(p)), kept: places, bad: out, now: [i] } }, pile: { cells: pile },
            }
          }
          pile.push(towers[i]); places.push(i)
          const more = i < towers.length - 1
          yield {
            at: 'put', say: out.length ? `The ${towers[i]} goes on the pile. It is lit ${more ? 'for now' : 'for good, because it is the last one'}.` : `${i ? `The ${towers[i]} is lower than the ${pile.at(-2)} on top, so it takes no light from anybody` : `The first tower, a ${towers[i]}`}. On the pile with it${more ? '' : ', it is the last one'}.`,
            vars: { height: towers[i] },
            towers: { cells: towers, tone: { gone: range(0, i).filter((p) => !places.includes(p)), kept: places.slice(0, -1), now: [i] } }, pile: { cells: pile, tone: { now: [pile.length - 1] } },
          }
        }
        yield { at: 'end', say: `No more towers can come. Whoever is on the pile is lit: ${and(pile)}.`, vars: {}, towers: { cells: towers, tone: { good: places } }, pile: { cells: pile, tone: { good: range(0, pile.length) } } }
        return pile
      },
      code: {
        python: `
def lit_towers(towers):
    pile = []                                 #@ begin
    for height in towers:
        while pile and pile[-1] <= height:    #@ drop
            pile.pop()                        #@ drop
        pile.append(height)                   #@ put
    return pile                               #@ end
`,
        js: `
function litTowers(towers) {
  const pile = [];                            //@ begin
  for (const height of towers) {
    while (pile.length && pile[pile.length - 1] <= height) {   //@ drop
      pile.pop();                             //@ drop
    }
    pile.push(height);                        //@ put
  }
  return pile;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] litTowers(int[] towers) {
    int[] pile = new int[towers.length];
    int size = 0;                             //@ begin
    for (int height : towers) {
      while (size > 0 && pile[size - 1] <= height) {   //@ drop
        size--;                               //@ drop
      }
      pile[size++] = height;                  //@ put
    }
    return Arrays.copyOf(pile, size);         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> litTowers(const vector<int>& towers) {
  vector<int> pile;                           //@ begin
  for (int height : towers) {
    while (!pile.empty() && pile.back() <= height) {   //@ drop
      pile.pop_back();                        //@ drop
    }
    pile.push_back(height);                   //@ put
  }
  return pile;                                //@ end
}
`,
      },
    },
    {
      id: 'begin-at-the-lamp',
      name: 'Begin at the lamp',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each tower. Next to the answer only one number is remembered.',
      idea: [
        'Go to the lamp and look at the row the way the light does. The last tower is lit, that is certain, and nothing that comes later can change it. So every decision is final at once, and no pile is needed.',
        'Walk away from the lamp and remember one number, the highest tower passed so far. If the next tower is higher, light reaches its top, and it becomes the new highest one. If not, it stands in the shadow.',
        'You find the lit towers from right to left. The answer wants them from left to right, so turn the list round at the end.',
      ],
      right: 'A tower is higher than all towers in front of it exactly when it is higher than the highest of them. That one number stands for all of them, and when you walk from the lamp you always have it.',
      use: 'Whenever the whole row is there from the beginning. It is the fastest way, and it remembers only one number.',
      views: { towers: { type: 'row', label: 'towers, the lamp is on the right', bars: true }, lit: { type: 'items', label: 'lit, in the order of the walk' } },
      *steps({ towers }) {
        const n = towers.length, lit = [], places = []
        let highest = 0
        yield { at: 'begin', say: 'Stand at the lamp. No tower was passed yet, so the highest so far is 0.', vars: { highest }, towers: { cells: towers }, lit: { cells: [] } }
        for (let i = n - 1; i >= 0; i--) {
          const old = highest, holder = places.at(-1), free = towers[i] > highest
          if (free) { highest = towers[i]; lit.push(highest); places.push(i) }
          yield {
            at: free ? ['compare', 'keep'] : 'compare',
            say: i === n - 1 ? `The ${towers[i]} stands right at the lamp. It is lit, and it is the highest so far.` : free ? `${towers[i]} is higher than ${old}. Light reaches its top, and ${towers[i]} is the highest from now on.` : `${towers[i]} is ${towers[i] === old ? 'only as high as' : 'lower than'} the ${old} further right. It stands in the shadow.`,
            vars: { highest },
            towers: { cells: towers, tone: { gone: range(i + 1, n).filter((p) => !places.includes(p)), good: free ? places.slice(0, -1) : places, pair: free || holder === undefined ? [] : [holder], [free ? 'now' : 'bad']: [i] } },
            lit: { cells: lit, tone: free ? { now: [lit.length - 1] } : {} },
          }
        }
        const answer = [...lit].reverse()
        yield { at: 'turn', say: `The walk found ${and(lit)}, from right to left. ${lit.length === 1 ? 'With a single one there is nothing to turn round.' : `Turned round this is ${and(answer)}.`}`, vars: { highest }, towers: { cells: towers, tone: { good: places } }, lit: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def lit_towers(towers):
    lit = []
    highest = 0                       #@ begin
    for height in reversed(towers):
        if height > highest:          #@ compare
            highest = height          #@ keep
            lit.append(height)        #@ keep
    lit.reverse()                     #@ turn
    return lit                        #@ turn
`,
        js: `
function litTowers(towers) {
  const lit = [];
  let highest = 0;                              //@ begin
  for (let i = towers.length - 1; i >= 0; i--) {
    if (towers[i] > highest) {                  //@ compare
      highest = towers[i];                      //@ keep
      lit.push(highest);                        //@ keep
    }
  }
  return lit.reverse();                         //@ turn
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] litTowers(int[] towers) {
    List<Integer> lit = new ArrayList<>();
    int highest = 0;                            //@ begin
    for (int i = towers.length - 1; i >= 0; i--) {
      if (towers[i] > highest) {                //@ compare
        highest = towers[i];                    //@ keep
        lit.add(highest);                       //@ keep
      }
    }
    Collections.reverse(lit);                   //@ turn
    return lit.stream().mapToInt(Integer::intValue).toArray();   //@ turn
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> litTowers(const vector<int>& towers) {
  vector<int> lit;
  int highest = 0;                              //@ begin
  for (int i = (int)towers.size() - 1; i >= 0; i--) {
    if (towers[i] > highest) {                  //@ compare
      highest = towers[i];                      //@ keep
      lit.push_back(highest);                   //@ keep
    }
  }
  reverse(lit.begin(), lit.end());              //@ turn
  return lit;                                   //@ turn
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares each tower only with the next one',
      js: `
function litTowers(towers) {
  return towers.filter((height, i) => i === towers.length - 1 || height > towers[i + 1]);
}
`,
    },
    {
      name: 'Lets a tower of the same height through',
      js: `
function litTowers(towers) {
  const lit = [];
  let highest = 0;
  for (let i = towers.length - 1; i >= 0; i--) {
    if (towers[i] >= highest) {
      highest = towers[i];
      lit.push(highest);
    }
  }
  return lit.reverse();
}
`,
    },
    {
      name: 'Forgets to turn the answer round',
      js: `
function litTowers(towers) {
  const lit = [];
  let highest = 0;
  for (let i = towers.length - 1; i >= 0; i--) {
    if (towers[i] > highest) {
      highest = towers[i];
      lit.push(highest);
    }
  }
  return lit;
}
`,
    },
    {
      name: 'Carries the highest tower from the wrong side',
      js: `
function litTowers(towers) {
  const lit = [];
  let highest = 0;
  for (const height of towers) {
    if (height > highest) {
      highest = height;
      lit.push(height);
    }
  }
  return lit;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the neighbour only', text: 'A tower can be higher than the next one and still be dark, because a higher one stands further on.', wrong: 'Compares each tower only with the next one', shows: { towers: [4, 2, 6] } },
    { title: 'Equal heights', text: 'The light comes in level. A tower of the same height is hit first and keeps the light, so the comparison has to be “higher than”, not “at least as high as”.', wrong: 'Lets a tower of the same height through', shows: { towers: [5, 5] } },
    { title: 'An answer that is back to front', text: 'Who walks from the lamp finds the towers in that order. The task wants them as they stand, from left to right.', wrong: 'Forgets to turn the answer round', shows: { towers: [3, 1] } },
    { title: 'Walking from the left with one number', text: 'The highest tower so far, seen from the left, tells which towers a lamp on the left would light. For a lamp on the right it says nothing.', wrong: 'Carries the highest tower from the wrong side', shows: { towers: [1, 2] } },
  ],
  questions: [
    { q: 'How many blocks are lit in all, not only top blocks?', a: 'Exactly as many as the highest tower has. At every height the light flies along until it hits the first tower that reaches so high, and there it ends. So each height lights one block, never two.' },
    { q: 'Why does one number do from the right, but not from the left?', a: 'Seen from the right, everything that can block a tower has been passed already. Seen from the left, it is still to come. So from the left you have to keep all candidates, and that is the pile.' },
    { q: 'Why do the numbers of the answer always get smaller?', a: 'Each number in the answer is larger than everything behind it, and the next number of the answer stands behind it. So it has to be smaller.' },
    { q: 'What is a leader?', a: 'A short name for a number that is larger than all numbers to its right. The last number is always one, and so is the last copy of the maximum.' },
    { q: 'Is this the same as the next larger value?', a: 'It is a part of it. The numbers without a larger or equal value behind them are the ones asked for here. To know the next larger value of every number you need the pile again, but then take off only the smaller values. Equal ones stay on it.' },
  ],
  related: ['next-larger-value-to-the-right', 'best-day-to-buy-and-sell', 'second-largest-number'],
}
