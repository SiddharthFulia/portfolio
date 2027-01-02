const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The calves of each elephant and the herd as a drawing, the founder on top.
function herd(motherOf) {
  const calves = motherOf.map(() => []), first = motherOf.indexOf(-1)
  motherOf.forEach((m, i) => calves[m]?.push(i))
  const all = first < 0 ? [] : [first]
  for (let i = 0; i < all.length; i++) all.push(...calves[all[i]])
  return { calves, first, all, tree: (tone = {}, notes = {}) => ({ cells: range(0, motherOf.length), kids: calves, root: first, tone, notes: { ...notes } }) }
}
const climb = (motherOf, i) => { const way = []; for (let at = i; at >= 0; at = motherOf[at]) way.push(at); return way }
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const generations = (n) => `${n} ${n === 1 ? 'generation' : 'generations'}`

export default {
  rank: 479,
  title: 'Height of a tree from a list of parents',
  also: ['height of a tree from a parent array', 'depth from parent pointers', 'compute tree height'],
  level: 'easy',
  sections: ['tree-techniques', 'graph-search'],
  tags: ['tree', 'breadth-first search', 'memoization', 'graph'],
  topics: ['trees', 'graph-traversal'],
  about: 'A herd book says for each elephant who its mother is. How many generations does the herd have?',

  task: [
    'All elephants of a herd come from one founder. They are numbered from 0, in no special order. `motherOf[i]` is the number of the mother of elephant `i`. The founder has -1 there, because nobody knows her mother.',
    'The founder is the first generation. Her calves are the second one, the calves of these are the third, and so on. A mother can have any number of calves. Return how many generations the herd has.',
  ],
  call: {
    name: 'countGenerations',
    takes: { motherOf: { type: 'int[]', label: 'Mother of each elephant', min: -1, max: 49999, least: 1, upTo: 50000, most: 10 } },
    gives: 'int',
    valid({ motherOf }) {
      const n = motherOf.length
      if (motherOf.filter((m) => m === -1).length !== 1) return 'Exactly one elephant is the founder. Write -1 there, and only there.'
      if (motherOf.some((m) => m >= n)) return `The elephants have the numbers 0 to ${n - 1}, so there is no mother ${Math.max(...motherOf)}.`
      return herd(motherOf).all.length < n ? 'Some elephants are their own grandmothers here. Everybody has to come from the founder.' : undefined
    },
  },
  examples: [
    { in: { motherOf: [4, -1, 1, 4, 1, 3, 5, 3, 2] }, out: 5, why: 'The longest line is 1, 4, 3, 5, 6: from the founder to elephant 6 there are five generations.' },
    { in: { motherOf: [2, 2, -1, 2, 2] }, out: 2, why: 'Elephant 2 is the mother of all others, so there is only the founder and her calves.' },
    { in: { motherOf: [-1] }, out: 1, why: 'A founder alone is one generation.' },
  ],
  limits: [
    { is: '1 to 50,000 elephants', so: 'If each has only one calf, the lines get very long. Following every one of them to the founder takes over a billion steps.' },
    { is: 'The numbers say nothing about the age', so: 'A mother can have a higher number than her calf. So one pass from 0 to the end is not enough.', met: ({ motherOf }) => motherOf.some((m, i) => m > i) && motherOf.some((m, i) => m >= 0 && m < i) },
  ],
  hints: [
    'Take one elephant. How do you find its generation from the list? What would you have to do to get the answer from that?',
    'The founder and her calves are easy to number. Which list would help you to go down from mothers to calves?',
    'If you know the generation of a mother, you know that of her calf as well. How can you avoid climbing the same way up twice?',
  ],
  asks: {
    views: { book: { type: 'row', label: 'mother of each elephant, above: its number' }, tree: { type: 'tree', label: 'the herd, below: generation' } },
    *steps({ motherOf }) {
      const { tree } = herd(motherOf), draw = (say, tone, notes, mark) => ({ say, book: { cells: motherOf, tone: mark ?? {} }, tree: tree(tone, notes) })
      yield draw('The list holds a mother for each elephant. -1 stands at place 1, so elephant 1 is the founder.', { now: [1] }, { 1: 1 }, { now: [1] })
      yield draw('Elephants 2 and 4 have a 1 in the list: they are calves of the founder, the second generation.', { good: [1], now: [2, 4] }, { 1: 1, 2: 2, 4: 2 }, { now: [2, 4] })
      yield draw('8 is a calf of 2, and 0 and 3 are calves of 4. That is the third generation.', { good: [1, 2, 4], now: [8, 0, 3] }, { 1: 1, 2: 2, 4: 2, 8: 3, 0: 3, 3: 3 }, { now: [8, 0, 3] })
      yield draw('Only 3 has calves, and of these only 5. The last one is 6, in the fifth generation.', { good: [1, 4, 3, 5], now: [6] }, { 1: 1, 4: 2, 3: 3, 5: 4, 6: 5 }, { now: [6] })
      yield draw('Asked for is this number: 5 generations, the height of the tree.', { good: [1, 4, 3, 5, 6] }, { 1: 1, 4: 2, 3: 3, 5: 4, 6: 5 })
    },
  },
  hidden: [
    { name: 'Mother and calf', in: { motherOf: [1, -1] }, breaks: 'Code that goes through the list once from the front.', catches: ['Goes through the list once from the front', 'Climbs up from the last elephant only'] },
    { name: 'One long line, founder first', in: { motherOf: [-1, 0, 1, 2, 3, 4] }, breaks: 'Code that counts the steps between people instead of the people: that would be 5.' },
    { name: 'One long line, founder last', in: { motherOf: [1, 2, 3, 4, 5, -1] }, breaks: 'Code that climbs up from the last elephant only.', catches: ['Goes through the list once from the front', 'Climbs up from the last elephant only'] },
    { name: 'Two lines of different length', in: { motherOf: [-1, 0, 1, 2, 0, 4] }, breaks: 'Code that counts how many of them are mothers.', catches: ['Climbs up from the last elephant only', 'Counts how many of them are mothers'] },
    { name: 'The longest line ends in the middle', in: { motherOf: [3, 3, 4, -1, 5, 0, 1] }, breaks: 'Code that counts how many of them are mothers, or that goes through the list once from the front.', catches: ['Goes through the list once from the front', 'Climbs up from the last elephant only', 'Counts how many of them are mothers'] },
    { name: 'Everybody has two calves', in: { motherOf: [-1, 0, 0, 1, 1, 2, 2, 3, 3] }, breaks: 'Code that counts how many of them are mothers.', catches: ['Counts how many of them are mothers'] },
    { name: 'Many calves, one of them a mother', in: { motherOf: [5, 5, 5, 2, 5, -1, 5, 5] }, breaks: 'Code that gives the same number to all on the way.', catches: ['Goes through the list once from the front', 'Climbs up from the last elephant only', 'Gives the same number to all on the way'] },
    { name: 'Meets the known way far up', in: { motherOf: [2, 6, 4, 1, 3, 0, -1] }, breaks: 'Code that climbs up from the last elephant only, or that goes through the list once from the front.', catches: ['Goes through the list once from the front', 'Climbs up from the last elephant only'] },
    { name: '2,000 generations', in: { motherOf: range(1, 2001).map((m) => (m < 2000 ? m : -1)) }, breaks: 'Code that climbs up from the last elephant only, or that goes through the list once from the front.', catches: ['Goes through the list once from the front', 'Climbs up from the last elephant only'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Climb up from every elephant” runs out of time here in some languages.', catches: ['climb-from-each: python, cpp', 'Goes through the list once from the front', 'Climbs up from the last elephant only', 'Counts how many of them are mothers', 'Gives the same number to all on the way'], near: ['climb-from-each: js, java'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Climb up from every elephant” runs out of time here in Python.', catches: ['climb-from-each: python', 'Goes through the list once from the front', 'Climbs up from the last elephant only'], near: ['climb-from-each: js, java, cpp'] },
  ],
  random(r, n = r.int(1, 10)) {
    const near = n > 10 || r.chance(0.6), names = r.shuffle(range(0, n)), motherOf = Array(n).fill(-1)
    for (let i = 1; i < n; i++) motherOf[names[i]] = names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)]
    return { motherOf }
  },
  worst: (n) => ({ motherOf: range(1, n + 1).map((m) => (m < n ? m : -1)) }),

  approaches: [
    {
      id: 'climb-from-each',
      name: 'Climb up from every elephant',
      time: 'O(n · h)', space: 'O(1)',
      cost: 'From each of the n elephants you climb up to the founder, over h generations at most. In a single long line h is as large as n.',
      idea: 'Take an elephant and look up its mother, then the mother of that one, and so on until the -1 comes. The number of elephants on this way is its generation. Do that for all of them and keep the largest number.',
      right: 'Every elephant has only one mother, so there is only one way up, and it ends at the founder. On it stands one elephant of each generation. The herd has as many generations as the youngest elephant says, and none is left out.',
      use: 'For small lists and flat trees. It needs no memory, and there is hardly anything to get wrong.',
      views: { book: { type: 'row', label: 'mother of each elephant, above: its number' }, tree: { type: 'tree', label: 'the herd, below: generation' } },
      *steps({ motherOf }) {
        const { tree } = herd(motherOf), notes = {}, done = []
        let best = 0, looks = 0
        for (let i = 0; i < motherOf.length; i++) {
          const way = climb(motherOf, i), better = way.length > best
          looks += way.length
          notes[i] = way.length
          best = Math.max(best, way.length)
          yield {
            at: ['climb', 'best'], vars: { looks, best },
            say: `${way.length === 1 ? `${i} is the founder: generation 1.` : `From ${i} up: ${way.slice(1).join(', ')}. That is generation ${way.length}.`}${better ? (best > way.length || i ? ' More than before.' : '') : ''}`,
            book: { cells: motherOf, tone: { now: [i], pair: way.slice(1) } }, tree: tree({ kept: done, now: [i], pair: way.slice(1) }, notes),
          }
          done.push(i)
        }
        const last = done.find((i) => notes[i] === best)
        yield { at: 'end', say: `${generations(best)}. ${looks} looks into the list were needed for ${motherOf.length} ${motherOf.length === 1 ? 'elephant' : 'elephants'}.`, vars: { looks, best }, book: { cells: motherOf }, tree: tree({ good: climb(motherOf, last) }, notes) }
        return best
      },
      code: {
        python: `
def count_generations(mother_of):
    best = 0
    for i in range(len(mother_of)):
        who, steps = i, 0
        while who != -1:
            who = mother_of[who]            #@ climb
            steps += 1
        best = max(best, steps)             #@ best
    return best                             #@ end
`,
        js: `
function countGenerations(motherOf) {
  let best = 0;
  for (let i = 0; i < motherOf.length; i++) {
    let steps = 0;
    for (let who = i; who !== -1; who = motherOf[who]) { steps++; }  //@ climb
    best = Math.max(best, steps);           //@ best
  }
  return best;                              //@ end
}
`,
        java: `
class Solution {
  static int countGenerations(int[] motherOf) {
    int best = 0;
    for (int i = 0; i < motherOf.length; i++) {
      int steps = 0;
      for (int who = i; who != -1; who = motherOf[who]) steps++;  //@ climb
      best = Math.max(best, steps);         //@ best
    }
    return best;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countGenerations(vector<int>& motherOf) {
  int best = 0;
  for (int i = 0; i < (int)motherOf.size(); i++) {
    int steps = 0;
    for (int who = i; who != -1; who = motherOf[who]) steps++;    //@ climb
    best = max(best, steps);                //@ best
  }
  return best;                              //@ end
}
`,
      },
    },
    {
      id: 'by-generation',
      name: 'Go down from the founder, one generation at a time',
      time: 'O(n)', space: 'O(n)',
      cost: 'Turning the list round takes one step for each elephant. After that everybody belongs to one generation and is looked at once.',
      idea: [
        'The list leads from the calf to the mother. Turn it round: write down for every mother which calves she has. Now you can go from the top to the bottom.',
        'Begin with the founder as the first generation. All calves of one generation together are the next one. Count until there are no more calves.',
      ],
      right: 'If generation 3 is complete, then all their calves are exactly generation 4, because each elephant has only one mother and she is one generation above. So nobody is missing and nobody comes twice. The last generation with somebody in it gives the height.',
      use: 'When you want to go on with the tree afterwards. The lists of children are needed for most other questions too.',
      views: { calves: { type: 'map', label: 'mother and her calves' }, tree: { type: 'tree', label: 'the herd, below: generation' } },
      *steps({ motherOf }) {
        const { tree, calves, first } = herd(motherOf), notes = {}, done = [], pairs = calves.map((c, i) => [i, c.join(', ')]).filter(([, c]) => c)
        const draw = (at, say, tone, count, mark = []) => ({ at, say, vars: { count }, calves: { pairs, tone: { now: mark } }, tree: tree(tone, notes) })
        yield draw('lists', `Turn the list round, so that each mother knows her calves. ${first} has no mother and is the founder.`, { now: [first] }, 0)
        let level = [first], count = 0
        while (level.length) {
          count++
          for (const i of level) notes[i] = count
          const next = level.flatMap((i) => calves[i]), mothers = level.filter((i) => calves[i].length)
          yield draw(['count', 'next'], `Generation ${count}: ${and(level)}. ${next.length ? `${mothers.length < level.length ? `Of them ${and(mothers)} ${mothers.length === 1 ? 'has' : 'have'} calves` : level.length === 1 ? 'The calves are' : 'All have calves'}: ${and(next)}.` : 'No calves, so this is the last one.'}`, { good: done, now: level, pair: next }, count, mothers)
          done.push(...level)
          level = next
        }
        yield draw('end', `Nobody is left. The herd has ${generations(count)}.`, { good: done }, count)
        return count
      },
      code: {
        python: `
def count_generations(mother_of):
    calves = [[] for _ in mother_of]
    level = []
    for i, mother in enumerate(mother_of):
        (level if mother == -1 else calves[mother]).append(i)    #@ lists
    count = 0
    while level:
        count += 1                                               #@ count
        level = [calf for who in level for calf in calves[who]]  #@ next
    return count                                                 #@ end
`,
        js: `
function countGenerations(motherOf) {
  const calves = motherOf.map(() => []);
  let level = [];
  motherOf.forEach((mother, i) => {
    (mother === -1 ? level : calves[mother]).push(i);            //@ lists
  });
  let count = 0;
  while (level.length) {
    count++;                                                     //@ count
    level = level.flatMap((who) => calves[who]);                 //@ next
  }
  return count;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countGenerations(int[] motherOf) {
    List<List<Integer>> calves = new ArrayList<>();
    for (int i = 0; i < motherOf.length; i++) calves.add(new ArrayList<>());
    List<Integer> level = new ArrayList<>();
    for (int i = 0; i < motherOf.length; i++) {
      (motherOf[i] == -1 ? level : calves.get(motherOf[i])).add(i);        //@ lists
    }
    int count = 0;
    while (!level.isEmpty()) {
      count++;                                                   //@ count
      List<Integer> next = new ArrayList<>();
      for (int who : level) next.addAll(calves.get(who));        //@ next
      level = next;
    }
    return count;                                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countGenerations(vector<int>& motherOf) {
  vector<vector<int>> calves(motherOf.size());
  vector<int> level;
  for (int i = 0; i < (int)motherOf.size(); i++) {
    (motherOf[i] == -1 ? level : calves[motherOf[i]]).push_back(i);        //@ lists
  }
  int count = 0;
  while (!level.empty()) {
    count++;                                                     //@ count
    vector<int> next;
    for (int who : level) next.insert(next.end(), calves[who].begin(), calves[who].end());  //@ next
    level = next;
  }
  return count;                                                  //@ end
}
`,
      },
    },
    {
      id: 'stop-where-known',
      name: 'Climb only until somebody knows the answer',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every elephant gets its number once. It is climbed over once before that, and later climbs stop as soon as they reach it.',
      idea: [
        'Climb up from an elephant as before, but note who stands on the way. On the way back down give each of them a number, one more than the mother has.',
        'With the next elephant you do not have to go to the founder any more. As soon as you reach somebody with a number, you stop there and number the few new ones below.',
      ],
      right: 'The number of a calf is always that of its mother plus 1, and the founder has 1. Going back down, the mother is numbered before the calf, so the rule can be used at once. A number never changes later, since nobody gets another mother. So it is right to stop at it.',
      use: 'The best choice if you only need the numbers: no lists of children, and it is as quick as the walk from the top.',
      views: { tree: { type: 'tree', label: 'the herd, below: generation' }, way: { type: 'stack', label: 'on the way up, still without a number' } },
      *steps({ motherOf }) {
        const { tree } = herd(motherOf), level = {}, done = []
        let best = 0, looks = 0
        const draw = (at, say, tone, way = []) => ({ at, say, vars: { looks, best }, tree: tree({ good: done, ...tone }, level), way: { cells: way } })
        for (let i = 0; i < motherOf.length; i++) {
          const way = []
          let who = i
          while (who !== -1 && level[who] === undefined) { way.push(who); who = motherOf[who]; looks++ }
          const top = who === -1 ? 0 : level[who], rest = way.slice(1)
          if (!way.length) { yield draw('known', `Elephant ${i} has a number already, ${top}. It was on the way of an earlier one.`, { now: [i] }); continue }
          yield draw(['climb', 'known'], `Climb up from ${i}${rest.length ? ` over ${and(rest)}` : ''}. ${who === -1 ? `${way.at(-1)} has no mother, so ${way.at(-1)} is the founder.` : `The mother ${who} is known already: generation ${top}. Stop here.`}`, { now: way, ...(who === -1 ? {} : { pair: [who] }) }, way)
          let number = top
          for (const x of [...way].reverse()) level[x] = ++number
          const better = number > best
          best = Math.max(best, number)
          done.push(...way)
          yield draw(['fill', 'best'], `Now back down: ${way.length === 1 ? `${i} gets ${number}` : `${[...way].reverse().map((x) => `${x} gets ${level[x]}`).join(', ')}`}.${better ? ` The largest number is ${best} now.` : ''}`, { now: way, ...(who === -1 ? {} : { pair: [who] }) })
        }
        yield draw('end', `Everybody has a number, and the largest is ${best}: ${generations(best)}. ${looks} looks upwards were enough, one for each elephant.`, {})
        return best
      },
      code: {
        python: `
def count_generations(mother_of):
    level = [0] * len(mother_of)
    best = 0
    for i in range(len(mother_of)):
        way, who = [], i
        while who != -1 and level[who] == 0:
            way.append(who)                      #@ climb
            who = mother_of[who]
        number = 0 if who == -1 else level[who]  #@ known
        while way:
            number += 1
            level[way.pop()] = number            #@ fill
        best = max(best, number)                 #@ best
    return best                                  #@ end
`,
        js: `
function countGenerations(motherOf) {
  const level = motherOf.map(() => 0);
  let best = 0;
  for (let i = 0; i < motherOf.length; i++) {
    const way = [];
    let who = i;
    while (who !== -1 && level[who] === 0) {
      way.push(who);                             //@ climb
      who = motherOf[who];
    }
    let number = who === -1 ? 0 : level[who];    //@ known
    while (way.length) {
      number++;
      level[way.pop()] = number;                 //@ fill
    }
    best = Math.max(best, number);               //@ best
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countGenerations(int[] motherOf) {
    int[] level = new int[motherOf.length];
    int best = 0;
    for (int i = 0; i < motherOf.length; i++) {
      Deque<Integer> way = new ArrayDeque<>();
      int who = i;
      while (who != -1 && level[who] == 0) {
        way.push(who);                           //@ climb
        who = motherOf[who];
      }
      int number = who == -1 ? 0 : level[who];   //@ known
      while (!way.isEmpty()) level[way.pop()] = ++number;  //@ fill
      best = Math.max(best, number);             //@ best
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countGenerations(vector<int>& motherOf) {
  vector<int> level(motherOf.size(), 0);
  int best = 0;
  for (int i = 0; i < (int)motherOf.size(); i++) {
    vector<int> way;
    int who = i;
    while (who != -1 && level[who] == 0) {
      way.push_back(who);                        //@ climb
      who = motherOf[who];
    }
    int number = who == -1 ? 0 : level[who];     //@ known
    for (; !way.empty(); way.pop_back()) level[way.back()] = ++number;  //@ fill
    best = max(best, number);                    //@ best
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through the list once from the front',
      js: `
function countGenerations(motherOf) {
  const level = motherOf.map(() => 0);
  motherOf.forEach((mother, i) => { level[i] = mother === -1 ? 1 : level[mother] + 1; });
  return level.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Climbs up from the last elephant only',
      js: `
function countGenerations(motherOf) {
  let steps = 0;
  for (let who = motherOf.length - 1; who !== -1; who = motherOf[who]) { steps++; }
  return steps;
}
`,
    },
    {
      name: 'Counts how many of them are mothers',
      js: `
function countGenerations(motherOf) {
  return new Set(motherOf).size;
}
`,
    },
    {
      name: 'Gives the same number to all on the way',
      js: `
function countGenerations(motherOf) {
  const level = motherOf.map(() => 0);
  let best = 0;
  for (let i = 0; i < motherOf.length; i++) {
    const way = [];
    let who = i;
    while (who !== -1 && level[who] === 0) { way.push(who); who = motherOf[who]; }
    const number = (who === -1 ? 0 : level[who]) + way.length;
    for (const x of way) { level[x] = number; }
    best = Math.max(best, number);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the order of the numbers', text: 'If you go through the list once and take the number of the mother plus 1, she must have got hers before. With a higher number she has none yet.', wrong: 'Goes through the list once from the front', shows: { motherOf: [1, 2, -1] } },
    { title: 'Following a single line', text: 'Neither the last elephant in the list nor the first line you find has to be the longest. All ends count, only the highest number is the answer.', wrong: 'Climbs up from the last elephant only', shows: { motherOf: [-1, 0, 1, 0] } },
    { title: 'Counting steps instead of generations', text: 'From the founder to her calf it is one step, but these are two generations. Some books define the height by steps, so read the question closely.' },
    { title: 'Counting the mothers', text: 'It looks as if every mother stood for one more generation. But several of them can belong to the same one, like two sisters who both have calves.', wrong: 'Counts how many of them are mothers', shows: { motherOf: [-1, 0, 0, 1, 2] } },
    { title: 'Noting the wrong number on the way', text: 'Only the elephant at the bottom gets the full number. Each one further up is one generation earlier, so count down the way when you fill it in.', wrong: 'Gives the same number to all on the way', shows: { motherOf: [1, -1, 1] } },
  ],
  questions: [
    { q: 'Why does nobody do the last way with recursion?', a: 'You can: the generation of a calf is that of its mother plus 1. But in one long line 50,000 calls would be open at once, and most languages give up long before.' },
    { q: 'What if there is a circle in the list?', a: 'Then the climb never ends. If you cannot trust the data, check first that there is one founder and that everybody is reached from her.' },
    { q: 'Can I do it without the lists of calves, but from the top?', a: 'Not well. To find the calves of one mother you would have to search the whole list, again for every mother. That is n times n steps.' },
    { q: 'What if there are several founders?', a: 'Then you have several trees. The second and the third way work as they are: put all founders into the first generation, or stop at each -1.' },
  ],
  related: ['depth-of-a-binary-tree', 'do-these-parents-form-a-tree', 'size-of-every-subtree'],
}
