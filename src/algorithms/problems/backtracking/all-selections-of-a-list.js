const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const chip = (xs) => (xs.length ? xs.join(' ') : 'nothing')
const bits = (x, width) => (width ? [...x.toString(2).padStart(width, '0')] : [])
const named = (xs) => (xs.length ? xs.join(' + ') : 'nothing')

export default {
  rank: 41,
  title: 'All selections of a list',
  known: ['power set', 'subsets'],
  also: ['generate all subsets', 'all combinations of any size', 'all subsequences of a set'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'bitmask'],
  topics: ['stacks', 'divide-conquer'],
  about: 'List every selection you can make from a few different numbers, from taking nothing to taking all.',

  task: [
    'A box holds a few weights. `nums` says how many grams each of them has, and no two are equally heavy. You put some of them on a scale: one, several, all of them, or none.',
    'Return every possible selection as a list of its numbers. The empty selection counts too. The order of the numbers inside a selection means nothing, so 5 and 20 is the same selection as 20 and 5 and may be listed only once. The selections can come in any order.',
  ],
  call: {
    name: 'allSelections',
    takes: { nums: { type: 'int[]', label: 'Weights', min: 1, max: 99, least: 0, upTo: 10, most: 4 } },
    gives: 'int[][]',
    valid: ({ nums }) => (new Set(nums).size < nums.length ? 'Weights: each number may come only once.' : undefined),
  },
  examples: [
    { in: { nums: [5, 20, 10] }, out: [[], [5], [20], [5, 20], [10], [5, 10], [20, 10], [5, 20, 10]], why: 'One empty selection, three with one weight, three with two and one with all three. Together that is 8.' },
    { in: { nums: [8, 3] }, out: [[], [8], [3], [8, 3]], why: 'Each of the two is either on the scale or not: 2 · 2 = 4.' },
    { in: { nums: [] }, out: [[]], why: 'With an empty box you can still do one thing: put nothing on the scale. So the answer holds one empty list.' },
  ],
  limits: [
    { is: '0 to 10 weights', so: 'Ten weights have 1,024 selections. Every further weight doubles them, and twenty give more than a million.' },
    { is: 'Numbers from 1 to 99, all different', so: 'Two selections with the same numbers would be made of the same weights, so there is nothing to compare afterwards.' },
  ],
  hints: [
    'What are the selections of a box with one weight? What changes when you put a second weight into the box?',
    'Go through the weights one after the other and make one small decision for each. How many ways through these decisions are there?',
    'Every selection answers the same questions with yes or no: is the first weight in, is the second one in, and so on. A row of yes and no can also be read as a number.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums', index: false }, found: { type: 'set', label: 'selections' } },
    *steps({ nums }) {
      const all = ['nothing', '5', '20', '10', '5 20', '5 10', '20 10', '5 20 10']
      const draw = (say, tone, n, last = []) => ({ say, nums: { cells: nums, tone }, found: { cells: all.slice(0, n), tone: { good: last } } })
      yield draw('There are three weights in the box: 5, 20 and 10 grams.', {}, 0)
      yield draw('An empty scale is a selection too. It is easy to forget.', {}, 1, ['nothing'])
      yield draw('Each weight alone makes three more.', { good: [0, 1, 2] }, 4, ['5', '20', '10'])
      yield draw('5 and 10 do not lie side by side in the list. That does not matter, you may take both.', { good: [0, 2] }, 6, ['5 10'])
      yield draw('10 and 5 would be the same two weights again, so that is not a new selection.', { bad: [0, 2] }, 6)
      yield draw('With 20 and 10, and with all three, there are 8. Return them in any order.', { good: [0, 1, 2] }, 8, all)
    },
  },
  hidden: [
    { name: 'One weight', in: { nums: [7] }, breaks: 'Code that stores the list of chosen numbers itself.', catches: ['Stores the list of chosen numbers itself', 'Leaves out the empty selection'] },
    { name: 'Lightest and heaviest', in: { nums: [99, 1] }, breaks: 'Code that lists the same selection once for each order.', catches: ['Lists the same selection once for each order', 'Stores the list of chosen numbers itself', 'Leaves out the empty selection'] },
    { name: 'Three in falling order', in: { nums: [9, 6, 2] }, breaks: 'Code that takes only numbers that stand side by side.', catches: ['Takes only numbers that stand side by side', 'Lists the same selection once for each order', 'Stores the list of chosen numbers itself', 'Leaves out the empty selection'] },
    { name: 'One is the sum of the others', in: { nums: [4, 6, 10] }, breaks: 'Code that leaves out the empty selection.', catches: ['Takes only numbers that stand side by side', 'Lists the same selection once for each order', 'Stores the list of chosen numbers itself', 'Leaves out the empty selection'] },
    { name: 'Four weights', in: { nums: [3, 12, 1, 40] }, breaks: 'Code that takes only numbers that stand side by side, or that lists the same selection once for each order.', catches: ['Takes only numbers that stand side by side', 'Lists the same selection once for each order', 'Stores the list of chosen numbers itself', 'Leaves out the empty selection'] },
    { name: 'Seven weights', in: { nums: [1, 2, 4, 8, 16, 32, 64] }, breaks: 'Code that stores the list of chosen numbers itself, or that leaves out the empty selection.', catches: ['Takes only numbers that stand side by side', 'Lists the same selection once for each order', 'Stores the list of chosen numbers itself', 'Leaves out the empty selection'] },
    { name: 'Ten weights, 1,024 selections', in: { nums: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1] }, breaks: 'Code that takes only numbers that stand side by side, or that lists the same selection once for each order.', catches: ['Takes only numbers that stand side by side', 'Lists the same selection once for each order', 'Stores the list of chosen numbers itself', 'Leaves out the empty selection'] },
  ],
  same: 'any order inside too',
  random: (r, n = r.int(0, 4)) => ({ nums: r.shuffle(upTo(40)).slice(0, n).map((x) => x + 1) }),

  approaches: [
    {
      id: 'double-the-list',
      name: 'Double the list with each weight',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'The list is twice as long after each weight, so it ends with 2 · 2 · … · 2 = 2ⁿ selections. Copying one takes up to n steps.',
      idea: [
        'With an empty box there is one selection, the empty one.',
        'Now a weight is added to the box. All the selections from before are still possible, without the new weight. Each of them is also possible with it. So make a copy of every selection, put the new weight into the copy, and keep both.',
      ],
      right: 'Take any selection and look at the last weight of the list. If it is not in, the selection was there before this weight came. If it is in, the rest without it was there before, and the copy adds it. Either way the selection arises once, and in one half only.',
      use: 'The shortest way to write it, with two loops and no recursion. All selections have to fit into memory, which they must anyway if you want to return them.',
      views: { old: { type: 'set', label: 'selections' }, fresh: { type: 'set', label: 'copies with the new weight' } },
      *steps({ nums }) {
        let selections = [[]]
        const draw = (at, say, number, fresh, tone = {}, freshTone = {}) => ({ at, say, vars: { ...(number ? { number } : {}), selections: selections.length }, old: { cells: selections.map(chip), tone }, fresh: { cells: fresh.map(chip), tone: freshTone } })
        yield draw('begin', 'Before any weight is looked at, there is one selection: nothing.', 0, [])
        for (const number of nums) {
          const withIt = []
          for (const selection of selections) {
            withIt.push([...selection, number])
            yield draw('add', `Copy ${selection.length ? named(selection) : 'the empty selection'} and add ${number}. That makes ${named(withIt.at(-1))}.`, number, withIt, { now: [chip(selection)] }, { now: [chip(withIt.at(-1))] })
          }
          selections = [...selections, ...withIt]
          yield draw('double', `${number} may be in or not, so both halves count. Now there are ${selections.length} selections.`, number, [], { pair: withIt.map(chip) })
        }
        yield draw('end', `No weight is left. ${selections.length === 1 ? 'There is 1 selection' : `There are ${selections.length} selections`}.`, 0, [], { good: selections.map(chip) })
        return selections
      },
      code: {
        python: `
def all_selections(nums):
    selections = [[]]                               #@ begin
    for number in nums:
        with_it = []
        for selection in selections:
            with_it.append(selection + [number])    #@ add
        selections += with_it                       #@ double
    return selections                               #@ end
`,
        js: `
function allSelections(nums) {
  let selections = [[]];                            //@ begin
  for (const number of nums) {
    const withIt = [];
    for (const selection of selections) {
      withIt.push([...selection, number]);          //@ add
    }
    selections = [...selections, ...withIt];        //@ double
  }
  return selections;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> allSelections(int[] nums) {
    List<List<Integer>> selections = new ArrayList<>();
    selections.add(new ArrayList<>());              //@ begin
    for (int number : nums) {
      List<List<Integer>> withIt = new ArrayList<>();
      for (List<Integer> selection : selections) {
        List<Integer> copy = new ArrayList<>(selection);   //@ add
        copy.add(number);                           //@ add
        withIt.add(copy);                           //@ add
      }
      selections.addAll(withIt);                    //@ double
    }
    return selections;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> allSelections(const vector<int>& nums) {
  vector<vector<int>> selections = {{}};            //@ begin
  for (int number : nums) {
    vector<vector<int>> withIt = selections;        //@ add
    for (vector<int>& copy : withIt) copy.push_back(number);              //@ add
    selections.insert(selections.end(), withIt.begin(), withIt.end());    //@ double
  }
  return selections;                                //@ end
}
`,
      },
    },
    {
      id: 'take-or-leave',
      name: 'Take it or leave it, one after the other',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'n decisions with two outcomes each lead to 2ⁿ ends, and at each end the selection is copied. Only the current selection and the waiting calls take extra memory.',
      idea: [
        'Go through the weights one by one. For each one there are two choices: take it, or leave it in the box. After the last weight a selection is finished and can be written down.',
        'Try taking it first and go on to the end. Then come back, take the weight off the scale again, and go on without it.',
      ],
      right: 'A selection is nothing but an answer to n questions: is this weight in? The two calls give both answers to each question, in every combination. Two different ways through the questions differ in at least one weight, so no selection is written down twice.',
      use: 'When a selection can be ruled out half way, for example because it is already too heavy. Then you do not make the calls below it, and save all the selections that begin like that.',
      views: { tree: { type: 'tree', label: 'the decisions, one weight per level' }, selections: { type: 'set', label: 'selections' } },
      *steps({ nums }) {
        const n = nums.length, cells = ['start'], kids = [], chosen = [], selections = []
        // Node 2i + 1 takes the next weight, node 2i + 2 leaves it.
        for (let id = 1; id < 2 ** (n + 1) - 1; id++) cells.push(id % 2 ? nums[Math.floor(Math.log2(id + 1)) - 1] : 'no')
        const way = [0], done = new Set()
        const draw = (at, say, full) => {
          const shown = way.filter((id) => 2 * id + 2 < cells.length)
          return {
            at, say, vars: { i: way.length - 1, chosen },
            tree: { cells, kids: cells.map((_, id) => (shown.includes(id) ? [2 * id + 1, 2 * id + 2] : [])), tone: { gone: shown.flatMap((id) => [2 * id + 1, 2 * id + 2]).filter((id) => done.has(id)), [full ? 'good' : 'now']: way.slice(1) } },
            selections: { cells: selections.map(chip), tone: { good: at === 'end' ? selections.map(chip) : full ? [chip(chosen)] : [] } },
          }
        }
        const write = () => { selections.push([...chosen]); return ` That was the last weight: write down ${chosen.length ? chip(chosen) : 'the empty selection'}.` }
        if (!n) selections.push([])
        yield n ? draw('begin', 'Nothing is chosen yet. The first decision is about the weight at place 0.') : draw(['begin', 'full'], 'There is nothing to decide, so the empty selection is finished at once.', true)
        function* decide(i) {
          if (i === n) return
          for (const take of [true, false]) {
            way.push(2 * way.at(-1) + (take ? 1 : 2))
            if (take) chosen.push(nums[i]); else chosen.pop()
            const last = i === n - 1, end = last ? write() : '', mark = take ? 'take' : 'leave'
            yield draw(last ? [mark, 'full'] : mark, take ? `Take ${nums[i]}.${end || ` Next comes ${nums[i + 1]}.`}` : last ? `Take ${nums[i]} off again and try without it.${end}` : `Everything with ${named(chosen.concat(nums[i]))} has been tried. Take ${nums[i]} off and go on to ${nums[i + 1]} without it.`, last)
            yield* decide(i + 1)
            done.add(way.pop())
          }
        }
        yield* decide(0)
        yield draw('end', `Both choices have been tried for every weight. ${selections.length === 1 ? 'There is 1 selection' : `There are ${selections.length} selections`}.`)
        return selections
      },
      code: {
        python: `
def all_selections(nums):
    selections = []
    chosen = []                              #@ begin

    def decide(i):
        if i == len(nums):
            selections.append(chosen[:])     #@ full
            return
        chosen.append(nums[i])               #@ take
        decide(i + 1)
        chosen.pop()                         #@ leave
        decide(i + 1)

    decide(0)
    return selections                        #@ end
`,
        js: `
function allSelections(nums) {
  const selections = [];
  const chosen = [];                         //@ begin

  function decide(i) {
    if (i === nums.length) {
      selections.push([...chosen]);          //@ full
      return;
    }
    chosen.push(nums[i]);                    //@ take
    decide(i + 1);
    chosen.pop();                            //@ leave
    decide(i + 1);
  }

  decide(0);
  return selections;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> allSelections(int[] nums) {
    List<List<Integer>> selections = new ArrayList<>();
    decide(nums, 0, new ArrayList<>(), selections);   //@ begin
    return selections;                                //@ end
  }

  static void decide(int[] nums, int i, List<Integer> chosen,
                     List<List<Integer>> selections) {
    if (i == nums.length) {
      selections.add(new ArrayList<>(chosen));        //@ full
      return;
    }
    chosen.add(nums[i]);                              //@ take
    decide(nums, i + 1, chosen, selections);
    chosen.remove(chosen.size() - 1);                 //@ leave
    decide(nums, i + 1, chosen, selections);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void decide(const vector<int>& nums, size_t i, vector<int>& chosen,
            vector<vector<int>>& selections) {
  if (i == nums.size()) {
    selections.push_back(chosen);                     //@ full
    return;
  }
  chosen.push_back(nums[i]);                          //@ take
  decide(nums, i + 1, chosen, selections);
  chosen.pop_back();                                  //@ leave
  decide(nums, i + 1, chosen, selections);
}

vector<vector<int>> allSelections(const vector<int>& nums) {
  vector<vector<int>> selections;
  vector<int> chosen;                                 //@ begin
  decide(nums, 0, chosen, selections);
  return selections;                                  //@ end
}
`,
      },
    },
    {
      id: 'count-in-base-two',
      name: 'Count upwards, the bits say who is in',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'The numbers from 0 to 2ⁿ − 1 are gone through once, and for each of them n bits are looked at. Apart from the answer only one selection is held.',
      idea: [
        'Written in base two, a number is a row of zeros and ones. Give each weight its own column: 1 means that it is in, 0 means that it is not.',
        'With n columns the numbers from 0 to 2ⁿ − 1 show every row of zeros and ones. So count from 0 up to there, and read one selection off each number.',
      ],
      right: 'Every number has exactly one form in base two, and with n columns there are 2ⁿ different rows, one for each number from 0 to 2ⁿ − 1. A row and a selection say the same thing. So counting meets every selection once, the empty one at 0 and the full one at the end.',
      use: 'When a selection should be a plain number: to use it as an index into a table, to compare two selections in one step, or to store many of them. It works up to about 30 weights, where the numbers get too long for 32 bits and the list far too long for anything.',
      views: { mask: { type: 'grid', label: 'mask in base two, one column for each weight' }, selections: { type: 'set', label: 'selections' } },
      *steps({ nums }) {
        const n = nums.length, selections = [], turned = [...nums].reverse()
        const draw = (at, say, mask, tone = {}) => ({
          at, say, vars: { mask },
          mask: { rows: [n ? bits(mask, n) : ['0']], top: n ? turned : [''], left: [String(mask)], tone: { good: bits(mask, n).flatMap((b, c) => (b === '1' ? [[0, c]] : [])) } },
          selections: { cells: selections.map(chip), tone },
        })
        yield draw('begin', n ? `${n} ${n === 1 ? 'weight needs 1 column' : `weights need ${n} columns`}. The last column belongs to ${nums[0]}, the first of the list. Count from 0 to ${2 ** n - 1}.` : 'There are no columns, so 0 is the only number to look at.', 0)
        for (let mask = 0; mask < 2 ** n; mask++) {
          const selection = nums.filter((_, i) => (mask >> i) & 1)
          selections.push(selection)
          yield draw(selection.length ? ['read', 'choose', 'write'] : n ? ['read', 'write'] : 'write', `${mask} is ${n ? bits(mask, n).join('') : '0'} in base two. ${selection.length ? selection.length > 1 ? `The ones stand under ${[...selection].reverse().slice(0, -1).join(', ')} and ${selection[0]}` : `Its only 1 stands under ${selection[0]}` : 'There is no 1 in it, so nothing is chosen'}.`, mask, { good: [chip(selection)] })
        }
        yield draw('end', `${2 ** n} would need one more column. All ${selections.length === 1 ? 'selections are there: only the empty one' : `${selections.length} selections are there`}.`, 2 ** n - 1, { good: selections.map(chip) })
        return selections
      },
      code: {
        python: `
def all_selections(nums):
    selections = []
    for mask in range(1 << len(nums)):       #@ begin
        selection = []
        for i, number in enumerate(nums):
            if mask >> i & 1:                #@ read
                selection.append(number)     #@ choose
        selections.append(selection)         #@ write
    return selections                        #@ end
`,
        js: `
function allSelections(nums) {
  const selections = [];
  for (let mask = 0; mask < 1 << nums.length; mask++) {    //@ begin
    const selection = [];
    for (let i = 0; i < nums.length; i++) {
      if (mask >> i & 1) selection.push(nums[i]);          //@ read choose
    }
    selections.push(selection);                            //@ write
  }
  return selections;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> allSelections(int[] nums) {
    List<List<Integer>> selections = new ArrayList<>();
    for (int mask = 0; mask < 1 << nums.length; mask++) {  //@ begin
      List<Integer> selection = new ArrayList<>();
      for (int i = 0; i < nums.length; i++) {
        if ((mask >> i & 1) == 1) selection.add(nums[i]);  //@ read choose
      }
      selections.add(selection);                           //@ write
    }
    return selections;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> allSelections(const vector<int>& nums) {
  int n = nums.size();
  vector<vector<int>> selections;
  for (int mask = 0; mask < 1 << n; mask++) {              //@ begin
    vector<int> selection;
    for (int i = 0; i < n; i++) {
      if (mask >> i & 1) selection.push_back(nums[i]);     //@ read choose
    }
    selections.push_back(selection);                       //@ write
  }
  return selections;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes only numbers that stand side by side',
      js: `
function allSelections(nums) {
  const selections = [[]];
  for (let from = 0; from < nums.length; from++) {
    for (let to = from; to < nums.length; to++) selections.push(nums.slice(from, to + 1));
  }
  return selections;
}
`,
    },
    {
      name: 'Lists the same selection once for each order',
      js: `
function allSelections(nums) {
  const selections = [], chosen = [];
  const add = () => {
    selections.push([...chosen]);
    for (const number of nums) {
      if (chosen.includes(number)) continue;
      chosen.push(number);
      add();
      chosen.pop();
    }
  };
  add();
  return selections;
}
`,
    },
    {
      name: 'Stores the list of chosen numbers itself',
      js: `
function allSelections(nums) {
  const selections = [], chosen = [];
  const decide = (i) => {
    if (i === nums.length) { selections.push(chosen); return; }
    chosen.push(nums[i]);
    decide(i + 1);
    chosen.pop();
    decide(i + 1);
  };
  decide(0);
  return selections;
}
`,
    },
    {
      name: 'Leaves out the empty selection',
      js: `
function allSelections(nums) {
  if (nums.length === 0) return [[]];
  const selections = [];
  for (let mask = 1; mask < 1 << nums.length; mask++) selections.push(nums.filter((_, i) => mask >> i & 1));
  return selections;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking stretches instead of selections', text: 'A loop over begin and end finds only numbers that stand side by side. A selection may skip some, such as 5 and 10 with the 20 between them left out.', wrong: 'Takes only numbers that stand side by side', shows: { nums: [5, 20, 10] } },
    { title: 'Letting earlier weights come back', text: 'If every call may choose from the whole list, 8 and 3 is found and 3 and 8 as well. Only look at weights further right than the last one chosen.', wrong: 'Lists the same selection once for each order', shows: { nums: [8, 3] } },
    { title: 'Forgetting to copy', text: '`selections.push(chosen)` stores a reference to one list that goes on changing. At the end it is empty, and so is every entry. Push a copy.', wrong: 'Stores the list of chosen numbers itself', shows: { nums: [8, 3] } },
    { title: 'Beginning to count at 1', text: 'The mask 0 stands for the empty selection. It belongs to the answer, so the loop has to begin there.', wrong: 'Leaves out the empty selection', shows: { nums: [8, 3] } },
  ],
  questions: [
    { q: 'Why are there 2ⁿ selections?', a: 'Each number is either in or out. That is one choice between two things for each number, and the choices do not depend on each other. So you multiply 2 by itself n times.' },
    { q: 'What changes when numbers can repeat?', a: 'Then the same selection arises from different places of the list. Sort the numbers first. When you leave one out, also skip all equal ones behind it, and each selection comes only once.' },
    { q: 'How do I get only the selections with k numbers?', a: 'Stop as soon as k numbers are chosen, and turn back when the weights that are left cannot fill up to k any more. That is much less work than making all selections and throwing most of them away.' },
    { q: 'Is a selection the same as a subsequence?', a: 'For different numbers there are equally many of both. A subsequence keeps the order of the list, and a selection has no order at all. When you go through the list from left to right, you get the selections written as subsequences.' },
    { q: 'Which of the three ways should I use?', a: 'Doubling is quickest to write. Taking or leaving is the one to build on when some selections can be ruled out early. Counting gives each selection a number, which helps when a table is filled for all of them.' },
  ],
  related: ['all-arrangements-of-a-list', 'place-n-queens'],
}
