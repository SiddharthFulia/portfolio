const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const either = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} or ${xs.at(-1)}`)
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five']
const big = (t) => t[0].toUpperCase() + t.slice(1)
const chip = (xs) => xs.join(' ')

// All rising rows with at most k numbers as a tree. The numbers that come too late share one node: 3+ stands for 3 and all behind it.
function rising(n, k) {
  const cells = ['start'], kids = [[]], at = { '': 0 }, late = {}
  const open = (path) => {
    const key = chip(path), missing = k - path.length, from = (path.at(-1) ?? 0) + 1
    for (let x = from; missing && x <= n; x++) {
      const cut = x > n - missing + 1, id = cells.push(cut && x < n ? `${x}+` : x) - 1
      kids.push([]); kids[at[key]].push(id)
      if (cut) { late[key] = id; break }
      at[chip([...path, x])] = id
      open([...path, x])
    }
  }
  open([])
  return { cells, kids, at, late }
}

export default {
  rank: 324,
  title: 'All groups of k numbers',
  known: ['combinations'],
  also: ['generate combinations', 'n choose k', 'all subsets of size k'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'combinations'],
  topics: ['stacks'],
  about: 'List all ways to choose k of the numbers from 1 to n when it does not matter who is named first.',

  task: [
    'In a mountain hut `n` children with the badges 1 to `n` take turns at cooking. Every evening a group of exactly `k` of them goes into the kitchen. The cook wants to see every possible group before she makes the plan.',
    'Return all groups of `k` different numbers from 1 to `n`, each as a list. The children of a group have no order, so 1, 3 and 3, 1 are the same two cooks and may be listed only once. The groups can come in any order too.',
  ],
  call: {
    name: 'allGroups',
    takes: {
      n: { type: 'int', label: 'Number of children', min: 1, max: 15, most: 5 },
      k: { type: 'int', label: 'Size of a group', min: 1, max: 15 },
    },
    gives: 'int[][]',
    valid: ({ n, k }) => (k > n ? 'Size of a group: there are not that many children.' : undefined),
  },
  examples: [
    { in: { n: 4, k: 3 }, out: [[1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4]], why: 'In a group of three out of four, exactly one child is missing: the 4, the 3, the 2 or the 1.' },
    { in: { n: 4, k: 2 }, out: [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]], why: 'Child 1 can cook with three others, child 2 with two new ones, and 3 with 4 is left.' },
    { in: { n: 3, k: 1 }, out: [[1], [2], [3]], why: 'A group of one is just one child, and there are three.' },
  ],
  limits: [
    { is: '1 to 15 children', so: '15 children make 32,768 selections of any size, but at most 6,435 groups of one size.' },
    { is: 'k from 1 to n', met: ({ n, k }) => n === k, so: 'With k = n there is a single group, all children. A search that tries much more for it does something wrong.' },
  ],
  hints: [
    'You find 1, 3 and later 3, 1. Which rule for writing down a group leaves only one of the two?',
    'If the numbers of a group always rise, the next number has to be larger than the last one. What does the search have to know at each step?',
    'You still need three numbers and you are at the last but one. Is it worth going on? Work out up to which number it is.',
  ],
  asks: {
    views: { children: { type: 'row', label: 'the children', index: false }, groups: { type: 'set', label: 'groups' } },
    *steps() {
      const all = ['1 2 3', '1 2 4', '1 3 4', '2 3 4']
      const draw = (say, tone, n, good = []) => ({ say, children: { cells: [1, 2, 3, 4], tone }, groups: { cells: all.slice(0, n), tone: { good } } })
      yield draw('Four children, n = 4. Three of them cook each evening, k = 3. Which groups are possible?', {}, 0)
      yield draw('1, 2 and 3 are one group. Child 4 has the evening off.', { good: [0, 1, 2] }, 1, ['1 2 3'])
      yield draw('3, 1 and 2 are the same three children named in another way. That is no new group.', { bad: [0, 1, 2] }, 1)
      yield draw('2 and 4 alone are too few. A group has exactly three.', { bad: [1, 3] }, 1)
      yield draw('Each time another child has the evening off. That makes four groups, and all four are the answer.', {}, 4, all)
    },
  },
  hidden: [
    { name: 'One child', in: { n: 1, k: 1 }, breaks: 'A loop that ends before the last child: with a single child nothing would be left.' },
    { name: 'Everybody cooks', in: { n: 5, k: 5 }, breaks: 'Code that lists the same children once for each order.', catches: ['Lists the same children once for each order', 'Goes on at the same number, so a child can come twice', 'Uses the limit of the first place for every place'] },
    { name: 'Four out of six', in: { n: 6, k: 4 }, breaks: 'Code that takes only children with neighbouring numbers.', catches: ['Lists the same children once for each order', 'Goes on at the same number, so a child can come twice', 'Uses the limit of the first place for every place', 'Takes only children with neighbouring numbers'] },
    { name: 'Two out of seven', in: { n: 7, k: 2 }, breaks: 'Code that goes on at the same number, so a child can come twice.', catches: ['Lists the same children once for each order', 'Goes on at the same number, so a child can come twice', 'Uses the limit of the first place for every place', 'Takes only children with neighbouring numbers'] },
    { name: 'All 15 but two', in: { n: 15, k: 13 }, breaks: 'Code that uses the limit of the first place for every place.', catches: ['Lists the same children once for each order', 'Goes on at the same number, so a child can come twice', 'Uses the limit of the first place for every place', 'Takes only children with neighbouring numbers'] },
    { name: '7 out of 15, the most groups', in: { n: 15, k: 7 }, breaks: 'Code that takes only children with neighbouring numbers, or that lists the same children once for each order.', catches: ['Lists the same children once for each order', 'Goes on at the same number, so a child can come twice', 'Uses the limit of the first place for every place', 'Takes only children with neighbouring numbers'] },
    { name: 'All 15 at once', in: { n: 15, k: 15 }, breaks: 'Code that goes on at the same number, so a child can come twice.', catches: ['Lists the same children once for each order', 'Goes on at the same number, so a child can come twice', 'Uses the limit of the first place for every place'] },
  ],
  same: 'any order inside too',
  random: (r) => { const n = r.int(1, 5); return { n, k: r.int(1, n) } },

  approaches: [
    {
      id: 'keep-the-right-size',
      name: 'Make all selections, keep those of size k',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'There are 2ⁿ selections, and each one is read off with n looks. For 15 children that is 32,768 selections, also when only 15 groups come out in the end.',
      idea: [
        'Each child is in the kitchen or not. Write that as a row of ones and zeros, one place for each child, with child 1 on the right. A 1 means: this child cooks.',
        'Such a row is a whole number in base two. Count from 0 to 2ⁿ − 1, and every possible row comes by once. Count the ones in it, and keep the row if there are exactly k.',
      ],
      right: 'The numbers from 0 to 2ⁿ − 1 are all rows of n zeros and ones, each once. A group of children is one such row, and it has exactly k ones. So no group is missed, and none can turn up twice, because two different rows differ in at least one child.',
      use: 'When n is small and the groups are wanted in all sizes anyway. For one size alone it does far too much.',
      views: { row: { type: 'grid', label: 'mask in base two, one column per child' }, groups: { type: 'set', label: 'groups' } },
      *steps({ n, k }) {
        const groups = [], numbers = range(1, n), columns = [...numbers].reverse()
        const bits = (mask) => columns.map((x) => (mask >> (x - 1)) & 1)
        const draw = (at, say, mask, tone, good = []) => ({ at, say, vars: { mask }, row: { rows: [bits(mask)], top: columns, left: [''], tone: { [tone]: bits(mask).flatMap((b, c) => (b ? [[0, c]] : [])) } }, groups: { cells: groups.map(chip), tone: { good } } })
        yield draw('begin', `One column for each child, child 1 on the right. A 1 below means: cooks. Read in base two the row is a number, mask. Go through all ${2 ** n} of them.`, 0, 'now')
        for (let mask = 1; mask < 2 ** n; mask++) {
          const group = numbers.filter((x) => (mask >> (x - 1)) & 1), fits = group.length === k
          if (fits) groups.push(group)
          yield fits
            ? draw(['read', 'keep'], `${mask} is ${bits(mask).join('')} in base two: ${group.length > 1 ? 'children' : 'child'} ${spoken(group)}. That is a group of ${k}, keep it.`, mask, 'good', [chip(group)])
            : draw('read', `${mask} is ${bits(mask).join('')}: ${group.length > 1 ? 'children' : 'child'} ${spoken(group)}. Too ${group.length > k ? 'many' : 'few'}, we need ${k}. Drop it.`, mask, 'bad')
        }
        yield draw('end', `${2 ** n} rows looked at, ${groups.length} kept. The other ${2 ** n - groups.length} were made for nothing.`, 0, 'now', groups.map(chip))
        return groups
      },
      code: {
        python: `
def all_groups(n, k):
    groups = []
    for mask in range(1 << n):                                    #@ begin
        group = [x for x in range(1, n + 1) if mask >> (x - 1) & 1]   #@ read
        if len(group) == k:
            groups.append(group)                                  #@ keep
    return groups                                                 #@ end
`,
        js: `
function allGroups(n, k) {
  const groups = [];
  for (let mask = 0; mask < 1 << n; mask++) {       //@ begin
    const group = [];
    for (let x = 1; x <= n; x++) {
      if (mask >> (x - 1) & 1) group.push(x);       //@ read
    }
    if (group.length === k) groups.push(group);     //@ keep
  }
  return groups;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> allGroups(int n, int k) {
    List<List<Integer>> groups = new ArrayList<>();
    for (int mask = 0; mask < 1 << n; mask++) {         //@ begin
      List<Integer> group = new ArrayList<>();
      for (int x = 1; x <= n; x++) {
        if ((mask >> (x - 1) & 1) == 1) group.add(x);   //@ read
      }
      if (group.size() == k) groups.add(group);         //@ keep
    }
    return groups;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> allGroups(int n, int k) {
  vector<vector<int>> groups;
  for (int mask = 0; mask < 1 << n; mask++) {           //@ begin
    vector<int> group;
    for (int x = 1; x <= n; x++) {
      if (mask >> (x - 1) & 1) group.push_back(x);      //@ read
    }
    if ((int)group.size() == k) groups.push_back(group);   //@ keep
  }
  return groups;                                        //@ end
}
`,
      },
    },
    {
      id: 'rising-numbers',
      name: 'Rising numbers, and stop when too few are left',
      time: 'O(k · C(n, k))', space: 'O(k)',
      cost: 'C(n, k) is the number of groups, and copying one takes k steps. No beginning is tried in vain. For 13 out of 15 children 559 numbers are written down in all, without the stop it would be 32,751.',
      idea: [
        'Write each group from its smallest number to its largest. Then every group has only one spelling, and the same children cannot come twice. Behind a number only larger ones may follow.',
        'Choose the smallest number, then the next one, until k are there. Copy the group, take the last number out again, and try the next larger one in its place.',
        'Before a number is tried, ask whether enough larger ones stand behind it to fill the group. If not, this number and all behind it are left out, with everything that would hang below them.',
      ],
      right: 'Every group has exactly one rising spelling, and the search tries each number that can come next in it. A number is left out only if fewer larger ones stand behind it than are still missing. No full group can begin like that, so the cut never costs an answer.',
      use: 'Whenever a fixed number of things has to be chosen. The question “can this beginning still be filled up?” is the first cut to look for in every search of this kind.',
      views: { tree: { type: 'tree', label: 'every path down is a group' }, groups: { type: 'set', label: 'groups' } },
      *steps({ n, k }) {
        const { cells, kids, at, late } = rising(n, k), group = [], groups = [], done = new Set()
        const way = () => range(0, group.length).map((i) => at[chip(group.slice(0, i))])
        const draw = (mark, say, tone, good = []) => ({
          at: mark, say, vars: { group, missing: k - group.length },
          tree: { cells, kids, tone: { kept: [...done], gone: Object.keys(late).filter((key) => done.has(at[key]) || group.join(' ').startsWith(key)).map((key) => late[key]), [tone]: way().slice(1) } },
          groups: { cells: groups.map(chip), tone: { good } },
        })
        const cut = (missing) => {
          const first = n - missing + 2, names = range(first, n), behind = n - first, need = missing - 1
          if (!need) return ''
          return ` ${spoken(names)} ${names.length > 1 ? 'are' : 'is'} cut untried: behind ${names.length > 1 ? `the ${first}` : 'it'} ${behind ? `${behind === 1 ? 'only one number is' : `only ${WORDS[behind]} are`} left` : 'nothing is left'}, but ${WORDS[need]} more ${need === 1 ? 'is' : 'are'} needed.`
        }
        yield draw('begin', `We look for groups of ${k}, written from small to large, so each has one spelling. group is what we have so far, missing how many it still needs.`, 'now')
        function* choose(from) {
          const missing = k - group.length, last = n - missing + 1, fit = range(from, last)
          if (!group.length) yield draw(['limit', 'stop'], `The smallest number can be ${either(fit)}.${cut(missing) || ' One number is all that is needed.'}`, 'now')
          for (const x of fit) {
            const back = x === from ? [] : ['back']
            const before = x === from ? `Take ${x}.` : missing === 1 ? `Step back: ${x - 1} goes out, ${x} comes in.` : `Below ${x - 1} all is tried: ${x - 1} goes out, ${x} comes in.`
            group.push(x)
            if (missing === 1) {
              groups.push([...group])
              yield draw([...back, 'take', 'full'], `${before} The group is full, write down ${chip(group)}.`, 'good', [chip(group)])
            } else {
              const next = range(x + 1, last + 1)
              yield draw([...back, 'take', 'limit'], `${before} ${missing === 2 ? 'One number is' : `${big(WORDS[missing - 1])} are`} missing, ${next.length === 1 ? `only ${next[0]} fits next` : `${either(next)} can come next`}.${cut(missing - 1)}`, 'now')
              yield* choose(x + 1)
            }
            done.add(at[chip(group)])
            group.pop()
          }
        }
        yield* choose(1)
        const tries = done.size
        let without = 0, rows = 1
        for (let size = 1; size <= k; size++) { rows = (rows * (n - size + 1)) / size; without += rows }
        yield draw('end', `Done, with ${groups.length === 1 ? 'one group' : `${groups.length} groups`}. ${tries === 1 ? 'Only one number was' : `${tries} numbers were`} written down${without > tries ? `. Without the cuts it would have been ${without}` : ''}.`, 'now', groups.map(chip))
        return groups
      },
      code: {
        python: `
def all_groups(n, k):
    groups = []
    group = []                               #@ begin

    def choose(start):
        missing = k - len(group)
        if missing == 0:
            groups.append(group[:])          #@ full
            return
        last = n - missing + 1               #@ limit
        for x in range(start, last + 1):     #@ stop
            group.append(x)                  #@ take
            choose(x + 1)
            group.pop()                      #@ back

    choose(1)
    return groups                            #@ end
`,
        js: `
function allGroups(n, k) {
  const groups = [];
  const group = [];                          //@ begin

  function choose(from) {
    const missing = k - group.length;
    if (missing === 0) {
      groups.push([...group]);               //@ full
      return;
    }
    const last = n - missing + 1;            //@ limit
    for (let x = from; x <= last; x++) {     //@ stop
      group.push(x);                         //@ take
      choose(x + 1);
      group.pop();                           //@ back
    }
  }

  choose(1);
  return groups;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> allGroups(int n, int k) {
    List<List<Integer>> groups = new ArrayList<>();
    choose(1, n, k, new ArrayList<>(), groups);      //@ begin
    return groups;                                   //@ end
  }

  static void choose(int from, int n, int k, List<Integer> group,
                     List<List<Integer>> groups) {
    int missing = k - group.size();
    if (missing == 0) {
      groups.add(new ArrayList<>(group));            //@ full
      return;
    }
    int last = n - missing + 1;                      //@ limit
    for (int x = from; x <= last; x++) {             //@ stop
      group.add(x);                                  //@ take
      choose(x + 1, n, k, group, groups);
      group.remove(group.size() - 1);                //@ back
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void choose(int from, int n, int k, vector<int>& group, vector<vector<int>>& groups) {
  int missing = k - group.size();
  if (missing == 0) {
    groups.push_back(group);                         //@ full
    return;
  }
  int last = n - missing + 1;                        //@ limit
  for (int x = from; x <= last; x++) {               //@ stop
    group.push_back(x);                              //@ take
    choose(x + 1, n, k, group, groups);
    group.pop_back();                                //@ back
  }
}

vector<vector<int>> allGroups(int n, int k) {
  vector<vector<int>> groups;
  vector<int> group;                                 //@ begin
  choose(1, n, k, group, groups);
  return groups;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists the same children once for each order',
      js: `
function allGroups(n, k) {
  const groups = [], group = [];
  const choose = () => {
    if (group.length === k) { groups.push([...group]); return; }
    for (let x = 1; x <= n; x++) if (!group.includes(x)) { group.push(x); choose(); group.pop(); }
  };
  if (n > 7) return [];
  choose();
  return groups;
}
`,
    },
    {
      name: 'Goes on at the same number, so a child can come twice',
      js: `
function allGroups(n, k) {
  if (n > 9) return [];
  const groups = [], group = [];
  const choose = (from) => {
    if (group.length === k) { groups.push([...group]); return; }
    for (let x = from; x <= n; x++) { group.push(x); choose(x); group.pop(); }
  };
  choose(1);
  return groups;
}
`,
    },
    {
      name: 'Uses the limit of the first place for every place',
      js: `
function allGroups(n, k) {
  const groups = [], group = [];
  const choose = (from) => {
    if (group.length === k) { groups.push([...group]); return; }
    for (let x = from; x <= n - k + 1; x++) { group.push(x); choose(x + 1); group.pop(); }
  };
  choose(1);
  return groups;
}
`,
    },
    {
      name: 'Takes only children with neighbouring numbers',
      js: `
function allGroups(n, k) {
  const groups = [];
  for (let from = 1; from + k - 1 <= n; from++) groups.push(Array.from({ length: k }, (_, i) => from + i));
  return groups;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting smaller numbers come later', text: 'If each place may take any child that is still free, 1, 2 and 2, 1 are both found. Tell the next step where it may begin: behind the number just taken.', wrong: 'Lists the same children once for each order', shows: { n: 2, k: 2 } },
    { title: 'Going on at the number just taken', text: 'The call has to get `x + 1`. With `x` the same child can be chosen again, and 1, 1 comes out as a group.', wrong: 'Goes on at the same number, so a child can come twice', shows: { n: 2, k: 2 } },
    { title: 'Working out the stop only once', text: 'How far the loop may go depends on how many numbers are missing now, not on k. Later places may go further to the right. With the first limit for all of them, child 4 never cooks.', wrong: 'Uses the limit of the first place for every place', shows: { n: 4, k: 3 } },
    { title: 'Moving a window over the numbers', text: 'A window finds only neighbours. 1, 2, 4 has a gap, and it is a group all the same.', wrong: 'Takes only children with neighbouring numbers', shows: { n: 4, k: 3 } },
  ],
  questions: [
    { q: 'How many groups of k out of n are there?', a: 'Choose one after the other: n · (n − 1) · … with k factors. That counts each group once for every order of its members, so divide by k!. For 3 out of 4 it is 4 · 3 · 2 / 6 = 4. The result is written C(n, k) and read “n choose k”.' },
    { q: 'What is the difference between a combination and a permutation?', a: 'In a combination only who is in it counts, as with the cooks here. In a permutation the order counts as well, as with the first three places of a race. One combination of three things has 3 · 2 · 1 = 6 permutations.' },
    { q: 'Is the stop worth it?', a: 'It depends on k. For 5 out of 15 the search writes down 4,367 numbers instead of 4,943, hardly less. For 13 out of 15 it is 559 instead of 32,751. The larger the group, the earlier a beginning is lost.' },
    { q: 'What if the things to choose from are not numbers?', a: 'Let the search choose places in the list instead of the things themselves. Start at place 0 and stop at n − missing, one less than before, because the last place is n − 1. When a group is full, put the things in for their places.' },
    { q: 'Why is a copy of the group stored?', a: 'There is only one list `group`, and it goes on changing. If you store the list itself, all answers point to it, and in the end it is empty.' },
  ],
  related: ['all-selections-of-a-list', 'all-arrangements-of-a-list', 'numbers-that-add-up-to-a-target'],
}
