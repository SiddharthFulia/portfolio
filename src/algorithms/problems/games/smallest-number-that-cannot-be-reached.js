const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const VIEWS = { map: { type: 'graph', directed: true, label: 'islands and boats, with the values so far' } }
// The islands on a flat ring, so that every boat has room
const places = (n) => upTo(n).map((i) => { const a = (2 * Math.PI * i) / n - Math.PI; return [1.5 * Math.cos(a), Math.sin(a)] })
const map = (boats, values, tone = {}, way = []) => ({
  nodes: boats.map((_, i) => `${i}`), edges: boats.flatMap((list, i) => list.map((to) => [i, to])), pos: places(boats.length),
  notes: Object.fromEntries(values.map((v, i) => [i, `= ${v}`])), tone, paths: way.length ? { pair: way } : {},
})
const some = (r, i, most) => r.shuffle(upTo(i)).slice(0, r.int(0, Math.min(i, most)))

export default {
  rank: 23005,
  title: 'Smallest number that cannot be reached',
  known: ['Grundy number', 'Mex'],
  also: ['minimum excluded value', 'nimber of a position', 'sprague grundy', 'nim value'],
  level: 'easy',
  sections: ['hashing'],
  parts: { games: 'several-games-at-once', hashing: 'inside-other-methods' },
  tags: ['game theory', 'hash set', 'dynamic programming'],
  topics: ['hash-tables'],
  about: 'Every island gets the smallest number that none of the islands reached by its boats has. A 0 then says: who stands here has lost.',

  task: [
    'Two players sail one ship between islands, in turns, and whoever finds no boat line loses. The islands are numbered from 0. From island `i` lines lead to the islands in the list `boats[i]`, and all of these have a smaller number than `i`. Some islands have no line at all.',
    'For a game like this it helps to give every island a value. Look at the islands to which its own lines lead directly. The value is the smallest whole number out of 0, 1, 2, 3 and so on that none of them has. Return the values of all islands, in the order of their numbers.',
  ],
  call: {
    name: 'valuesOf',
    takes: { boats: { type: 'int[][]', label: 'Lines from each island', min: 0, max: 998, least: 1, upTo: 1000, most: 7 } },
    gives: 'int[]',
    valid: ({ boats }) => (boats.some((list, i) => list.some((to) => to >= i)) ? 'A line may only lead to an island with a smaller number.' : boats.some((list) => new Set(list).size !== list.length) ? 'From one island no two lines lead to the same place.' : boats.some((list) => list.length > 100) ? 'An island has at most 100 lines.' : undefined),
  },
  examples: [
    { in: { boats: [[], [0], [0, 1], [1], [3, 2], [1, 2]] }, out: [0, 1, 2, 0, 1, 0], why: 'From island 4 lines lead to the values 0 and 2. The smallest number missing there is 1. From island 5 they lead to 1 and 2, so its value is 0.' },
    { in: { boats: [[], [], [1, 0], [2], [0, 2]] }, out: [0, 0, 1, 0, 2], why: 'Island 1 has no lines, so nothing is in the way of 0. Both lines of island 2 lead to a 0, and 1 is the next number.' },
    { in: { boats: [[], [0], [1], [2], [3]] }, out: [0, 1, 0, 1, 0], why: 'Each island only leads to the one before it, so 0 and 1 take turns.' },
  ],
  limits: [
    { is: '1 to 1,000 islands', so: 'The islands stand in such an order that the values behind all lines are known when you need them.' },
    { is: '0 to 100 lines from each island', so: 'No value can be larger than 100, as 100 lines lead to at most 100 different numbers.', met: ({ boats }) => boats.some((list) => list.length === 100) },
  ],
  hints: [
    'Which value has an island without any lines? Begin there, and go through the islands in the order of their numbers.',
    'For one island you only need the values at the other ends of its lines. Ask about 0, then 1, then 2: is it among them?',
    'With three lines the value is 0, 1, 2 or 3. So four boxes to tick are enough to find the smallest number that is missing.',
  ],
  asks: {
    views: VIEWS,
    *steps({ boats }) {
      yield { say: 'Six islands and the lines between them. Each line leads to an island with a smaller number.', map: map(boats, []) }
      yield { say: 'Island 0 has no line. No number is in the way, so its value is 0.', map: map(boats, [0], { good: [0] }) }
      yield { say: 'Island 1 leads to a 0. The smallest number that is missing there is 1.', map: map(boats, [0, 1], { good: [1], pair: [0] }, [[1, 0]]) }
      yield { say: 'Island 4 leads to the values 0 and 2. The answer is not 3, one above the largest, but the gap: 1.', map: map(boats, [0, 1, 2, 0, 1], { good: [4], pair: [3, 2] }, [[4, 3], [4, 2]]) }
      yield { say: 'Island 5 leads to 1 and 2. Getting to island 0 in two trips does not count. Its value is 0.', map: map(boats, [0, 1, 2, 0, 1, 0], { good: [5], pair: [1, 2], bad: [0] }, [[5, 1], [5, 2]]) }
      yield { say: 'Return all values in the order of the islands: 0, 1, 2, 0, 1, 0.', map: map(boats, [0, 1, 2, 0, 1, 0], { good: upTo(6) }) }
    },
  },
  hidden: [
    { name: 'A single island', in: { boats: [[]] }, breaks: 'Code that looks for the largest value among the lines. Here there is none, and the answer is 0.' },
    { name: 'Only to a 1', in: { boats: [[], [0], [1], [1]] }, breaks: 'Beginning the search at 1 as soon as there is a line. 0 is missing behind the lines of islands 2 and 3.', catches: ['Begins the search at 1', 'Takes the largest value plus one'] },
    { name: 'A gap in the middle', in: { boats: [[], [0], [0, 1], [0, 2]] }, breaks: 'Going one above the largest value. Island 3 leads to 0 and 2, and the gap between them is free.', catches: ['Takes the largest value plus one'] },
    { name: 'Two lines to equal values', in: { boats: [[], [], [0, 1]] }, breaks: 'Counting the lines. Both lead to a 0, so the next free number is 1 and not 2.', catches: ['Counts the lines'] },
    { name: 'Numbers of islands are no values', in: { boats: [[], [], [1], [2, 0]] }, breaks: 'Looking for the smallest missing number of an island. What counts is the value that stands there.', catches: ['Uses the numbers of the islands'] },
    { name: 'More than won and lost', in: { boats: [[], [0], [0, 1], [2, 1, 0]] }, breaks: 'Writing 1 for every island from which one can win. Island 3 leads to 0, 1 and 2, and its value is 3.', catches: ['Knows only won and lost'] },
    { name: 'Nothing but larger values', in: { boats: [[], [0], [1, 0], [2, 1], [2]] }, breaks: 'Counting how many different values there are. Islands 3 and 4 do not reach a 0, so that is their value.', catches: ['Counts the different values', 'Takes the largest value plus one'] },
    { name: 'A long chain', size: 1000, make: (r, n) => ({ boats: upTo(n).map((i) => (i ? [i - 1] : [])) }), want: ({ boats }) => boats.map((_, i) => i % 2), breaks: 'Going one above the value before. In a chain 0 and 1 take turns, up to the last island.', catches: ['Takes the largest value plus one', 'Counts the different values'] },
    { name: 'Two lines from each island', size: 1000, make: (r, n) => ({ boats: upTo(n).map((i) => [i - 2, i - 1].filter((x) => x >= 0)) }), want: ({ boats }) => boats.map((_, i) => i % 3), breaks: 'Working out a value anew for every line that leads to it. The number of ways grows with every island.' },
    { name: 'A hundred lines from each island', size: 1000, make: 'worst', want: ({ boats }) => boats.map((_, i) => i % 101), breaks: 'Values that go up to 100. Whoever has less room for ticks, or stops the search earlier, goes wrong.', catches: ['Knows only won and lost'] },
    { name: 'Largest size, lines by chance', size: 1000, make: (r, n) => ({ boats: upTo(n).map((i) => { const list = new Set(); while (list.size < Math.min(i, i % 10 ? 7 : 100)) list.add(r.int(0, i - 1)); return [...list] }) }), breaks: 'Counting the different values. With lines in all directions there is nearly always a gap.', catches: ['Counts the different values', 'Uses the numbers of the islands', 'Counts the lines'] },
  ],
  random: (r, n = r.int(1, 7)) => ({ boats: upTo(n).map((i) => some(r, i, n > 7 ? 100 : 3)) }),
  worst: (n) => ({ boats: upTo(n).map((i) => upTo(Math.min(i, 100)).map((k) => i - 1 - k)) }),

  approaches: [
    {
      id: 'ask-for-each-number',
      name: 'Ask for 0, then for 1, then for 2',
      time: 'O(m · k)', space: 'O(n + k)', growth: false,
      cost: 'For m lines in all and at most k from one island: each number that is asked for walks through the list once. With 100 lines each that is some 5 million looks.',
      idea: [
        'Go through the islands in the order of their numbers. Write down the values at the other ends of the lines, which are all known, because these islands came earlier.',
        'Then ask: is 0 among them? If not, 0 is the value. If it is, ask for 1, and so on. The first number that is missing is the value of the island.',
      ],
      right: 'The numbers are asked for from the smallest on, and the search stops at the first one that is missing. So nothing smaller is missing, and that is what the task asks for. It comes to an end, because a list of finitely many values cannot contain every number.',
      use: 'When you do it by hand, and for islands with few lines. Most positions of real games have only a few moves.',
      views: { ...VIEWS, reached: { type: 'row', index: false, label: 'values at the other ends of the lines' } },
      *steps({ boats }) {
        const values = [], draw = (at, say, vars, tone, way, cells, marks = {}) => ({ at, say, vars, map: map(boats, values, tone, way), reached: { cells, tone: marks } })
        yield draw('begin', 'No island has a value yet. Go through them in the order of their numbers.', {}, {}, [], [])
        for (const [i, list] of boats.entries()) {
          const reached = list.map((to) => values[to])
          let value = 0
          while (reached.includes(value)) value++
          values.push(value)
          const tried = [...new Set(reached.filter((v) => v < value))].sort((a, b) => a - b)
          yield draw(['reach', 'ask', 'write'], !list.length ? `Island ${i} has no line, so nothing is in the way of 0. That is its value.`
            : `Island ${i} leads to ${reached.length > 1 ? 'the values ' : ''}${spoken(reached)}. ${value ? `${spoken(tried)} ${tried.length > 1 ? 'are' : 'is'} there, ${value} is missing. So its value is ${value}.` : '0 is not among them, and nothing is smaller. So its value is 0.'.replace('among them', list.length > 1 ? 'among them' : 'there')}`, { value }, { good: [i], pair: list }, list.map((to) => [i, to]), reached, { kept: upTo(reached.length).filter((k) => reached[k] < value), gone: upTo(reached.length).filter((k) => reached[k] > value) })
        }
        yield draw('end', `Every island has its value. Return ${spoken(values)}.`, {}, { good: upTo(boats.length).filter((i) => !values[i]) }, [], [])
        return values
      },
      code: {
        python: `
def values_of(boats):
    values = []                                      #@ begin
    for targets in boats:
        reached = [values[to] for to in targets]     #@ reach
        value = 0                                    #@ ask
        while value in reached:                      #@ ask
            value += 1
        values.append(value)                         #@ write
    return values                                    #@ end
`,
        js: `
function valuesOf(boats) {
  const values = [];                                 //@ begin
  for (const targets of boats) {
    const reached = targets.map((to) => values[to]); //@ reach
    let value = 0;                                   //@ ask
    while (reached.includes(value)) value++;         //@ ask
    values.push(value);                              //@ write
  }
  return values;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] valuesOf(int[][] boats) {
    int[] values = new int[boats.length];            //@ begin
    for (int i = 0; i < boats.length; i++) {
      List<Integer> reached = new ArrayList<>();     //@ reach
      for (int to : boats[i]) reached.add(values[to]);   //@ reach
      int value = 0;                                 //@ ask
      while (reached.contains(value)) value++;       //@ ask
      values[i] = value;                             //@ write
    }
    return values;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> valuesOf(const vector<vector<int>>& boats) {
  vector<int> values;                                //@ begin
  for (const auto& targets : boats) {
    vector<int> reached;                             //@ reach
    for (int to : targets) reached.push_back(values[to]);   //@ reach
    int value = 0;                                   //@ ask
    while (find(reached.begin(), reached.end(), value) != reached.end()) value++;   //@ ask
    values.push_back(value);                         //@ write
  }
  return values;                                     //@ end
}
`,
      },
    },
    {
      id: 'tick-them-off',
      name: 'Tick the values off in a short list',
      time: 'O(n + m)', space: 'O(n + k)',
      cost: 'Every line makes one tick, and finding the first empty box takes no longer than the ticks did. With 100,000 lines that is a few hundred thousand steps.',
      idea: [
        'An island with k lines sees at most k different values. Among the k + 1 numbers from 0 to k at least one is therefore missing, so its value is at most k.',
        'Make a list with k + 1 empty boxes. For each line tick the box of the value at its other end. A value larger than k has no box and may be forgotten, as it cannot be in the way.',
        'The first box without a tick is the value of the island.',
      ],
      right: 'k ticks cannot fill k + 1 boxes, so there always is an empty one, and the search never runs off the end. Box v is ticked exactly if some line leads to the value v. The first empty box is thus the smallest number that no line leads to.',
      use: 'Whenever the smallest missing number of a short list is asked for. A hash set does the same, only with more work for each look.',
      views: { ...VIEWS, ticks: { type: 'row', label: 'a box for each number from 0 on' } },
      *steps({ boats }) {
        const values = [], draw = (at, say, vars, tone, way, cells, marks = {}) => ({ at, say, vars, map: map(boats, values, tone, way), ticks: { cells, tone: marks } })
        yield draw('begin', 'Each island gets as many boxes as it has lines, and one more. Begin with island 0.', {}, {}, [], [])
        for (const [i, list] of boats.entries()) {
          const ticks = Array(list.length + 1).fill(''), far = []
          for (const to of list) { if (values[to] < ticks.length) ticks[values[to]] = 'x'; else far.push(values[to]) }
          const value = ticks.indexOf(''), reached = [...new Set(list.map((to) => values[to]).filter((v) => v < ticks.length))].sort((a, b) => a - b)
          values.push(value)
          const first = `Island ${i}: ${list.length === 1 ? '1 line, so 2' : `${list.length || 'no'} lines, so ${list.length + 1}`} ${list.length ? 'boxes' : 'box'}.`
          yield draw(['boxes', ...(list.length ? ['tick'] : []), 'find'], `${first} ${reached.length ? `Tick ${spoken(reached)}.` : list.length ? '' : 'It stays empty.'}${far.length ? ` ${spoken([...new Set(far)])} has no box and is not in the way.` : ''} The first empty one is ${value}.`.replace(/ {2}/g, ' '), { value }, { good: [i], pair: list }, list.map((to) => [i, to]), ticks, { good: [value], kept: reached })
        }
        yield draw('end', `Return ${spoken(values)}. Where a 0 stands, the one who has to sail on loses against good play.`, {}, { bad: upTo(boats.length).filter((i) => !values[i]) }, [], [])
        return values
      },
      code: {
        python: `
def values_of(boats):
    values = []                                      #@ begin
    for targets in boats:
        ticked = [False] * (len(targets) + 1)        #@ boxes
        for to in targets:
            if values[to] < len(ticked):             #@ tick
                ticked[values[to]] = True
        value = 0                                    #@ find
        while ticked[value]:                         #@ find
            value += 1
        values.append(value)                         #@ find
    return values                                    #@ end
`,
        js: `
function valuesOf(boats) {
  const values = [];                                 //@ begin
  for (const targets of boats) {
    const ticked = Array(targets.length + 1).fill(false);   //@ boxes
    for (const to of targets) {
      if (values[to] < ticked.length) ticked[values[to]] = true;   //@ tick
    }
    let value = 0;                                   //@ find
    while (ticked[value]) value++;                   //@ find
    values.push(value);                              //@ find
  }
  return values;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] valuesOf(int[][] boats) {
    int[] values = new int[boats.length];            //@ begin
    for (int i = 0; i < boats.length; i++) {
      boolean[] ticked = new boolean[boats[i].length + 1];        //@ boxes
      for (int to : boats[i]) {
        if (values[to] < ticked.length) ticked[values[to]] = true;   //@ tick
      }
      int value = 0;                                 //@ find
      while (ticked[value]) value++;                 //@ find
      values[i] = value;                             //@ find
    }
    return values;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> valuesOf(const vector<vector<int>>& boats) {
  vector<int> values;                                //@ begin
  for (const auto& targets : boats) {
    vector<bool> ticked(targets.size() + 1, false);  //@ boxes
    for (int to : targets) {
      if (values[to] < (int)ticked.size()) ticked[values[to]] = true;   //@ tick
    }
    int value = 0;                                   //@ find
    while (ticked[value]) value++;                   //@ find
    values.push_back(value);                         //@ find
  }
  return values;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the largest value plus one',
      js: `
function valuesOf(boats) {
  const values = [];
  for (const targets of boats) values.push(Math.max(-1, ...targets.map((to) => values[to])) + 1);
  return values;
}
`,
    },
    {
      name: 'Begins the search at 1',
      js: `
function valuesOf(boats) {
  const values = [];
  for (const targets of boats) {
    const reached = new Set(targets.map((to) => values[to]));
    let value = targets.length ? 1 : 0;
    while (reached.has(value)) value++;
    values.push(value);
  }
  return values;
}
`,
    },
    {
      name: 'Counts the different values',
      js: `
function valuesOf(boats) {
  const values = [];
  for (const targets of boats) values.push(new Set(targets.map((to) => values[to])).size);
  return values;
}
`,
    },
    {
      name: 'Counts the lines',
      js: `
function valuesOf(boats) {
  return boats.map((targets) => targets.length);
}
`,
    },
    {
      name: 'Uses the numbers of the islands',
      js: `
function valuesOf(boats) {
  return boats.map((targets) => {
    let value = 0;
    while (targets.includes(value)) value++;
    return value;
  });
}
`,
    },
    {
      name: 'Knows only won and lost',
      js: `
function valuesOf(boats) {
  const values = [];
  for (const targets of boats) values.push(targets.some((to) => values[to] === 0) ? 1 : 0);
  return values;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going one above the largest', text: 'The value is not the next larger number but the smallest gap. If lines lead to 0 and 2, the 1 is free, and it does not matter how large the others are.', wrong: 'Takes the largest value plus one', shows: { boats: [[], [0], [0, 1], [0, 2]] } },
    { title: 'Leaving out the 0', text: 'An island with lines can have the value 0 too, namely if none of them leads to a 0. These are the lost islands of the game, so this is the most important case of all.', wrong: 'Begins the search at 1', shows: { boats: [[], [0], [1], [1]] } },
    { title: 'Mixing up number and value', text: 'The list of an island holds the numbers of other islands. To get a value you have to look it up first. At the first few islands both are often the same, which hides the mistake.', wrong: 'Uses the numbers of the islands', shows: { boats: [[], [], [1], [2, 0]] } },
    { title: 'Counting what is there', text: 'The number of different values behind the lines is only right if they have no gap. With 1 and 2 there are two values, but the 0 is missing.', wrong: 'Counts the different values', shows: { boats: [[], [0], [1, 0], [2, 1], [2]] } },
  ],
  questions: [
    { q: 'What does the value say about the game?', a: 'A 0 means lost for the one who has to sail on: no line leads to a 0, and every line leads to an island from which a 0 can be reached. Any other value means won, and a line to a 0 is the winning move.' },
    { q: 'Then why not write only won and lost?', a: 'For one ship that would do. With several ships at once, where a player moves one of them, won and lost are not enough. The values are: combine them with XOR, and the whole position is lost exactly if 0 comes out.' },
    { q: 'What do these values have to do with piles of stones?', a: 'From a pile of 3 stones you can get to 2, 1 and 0, so its value is 3. An island with the value 3 can go to islands with the values 0, 1 and 2 as well. So in a game it behaves like a pile of 3 stones.' },
    { q: 'What if the islands are not sorted?', a: 'Then bring them into an order in which every line leads backwards, or work out a value when it is first needed and remember it. If lines run in a circle, neither works, and some islands have no value of this kind.' },
  ],
  related: ['won-or-lost-for-any-allowed-moves', 'piles-with-allowed-moves', 'knock-down-one-or-two-pins', 'smallest-missing-positive-number', 'piles-of-stones'],
}
