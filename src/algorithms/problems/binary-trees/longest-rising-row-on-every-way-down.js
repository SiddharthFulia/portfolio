const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
function levels(cells) {
  const deep = [1]
  let most = 1
  kidsOf(cells).forEach((k, i) => k.forEach((x) => { if (x !== null) { deep[x] = deep[i] + 1; most = Math.max(most, deep[x]) } }))
  return most
}
// One shop after the other, with the sales value(i).
function line(n, value) {
  const out = [value(0)]
  for (let i = 1; i < n; i++) out.push(value(i), null)
  if (n > 1) out.pop()
  return out
}
// A line that goes on to the right, and on the left of each shop hangs one that founded nothing.
function comb(n, value) {
  const out = [value(0)]
  for (let i = 1; i + 1 < n; i += 2) out.push(value(i), value(i + 1), null, null)
  while (out.at(-1) === null) out.pop()
  return out
}

export default {
  rank: 12023,
  title: 'Longest rising row on every way down',
  known: ['longest increasing subsequence', 'patience sorting'],
  also: ['LIS on a tree', 'longest increasing subsequence on every root path', 'undo while walking a tree', 'rollback'],
  level: 'hard',
  sections: ['dp-sequences', 'tree-techniques'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'dynamic programming', 'binary search', 'depth-first search'],
  topics: ['trees', 'dp-lis', 'searching'],
  about: 'A bakery opens branch after branch. For each shop, pick the longest rising row among those it descends from.',

  task: [
    'A bakery began with one shop. Every shop founded at most two others, one on the left side of town and one on the right. So the shops form a binary tree with the first one as the `root`, and the value of each node is what the shop sold this year.',
    'For every shop look at its line: the first shop, the one founded by it, and so on down to the shop itself. Pick some shops out of this line, without changing their order, so that each one **sold more than the one picked before it**. You may leave out as many as you like, the shop at the end as well.',
    'Return for each shop how many you can pick at most. The answers stand in the order of the tree, level by level and from left to right, without gaps.',
  ],
  call: {
    name: 'longestRises',
    takes: { root: { type: 'tree', label: 'Sales, level by level', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { root: [20, 35, 15, 28, 50, null, 30, 40, null, null, null, 25] }, out: [1, 2, 1, 2, 3, 2, 3, 2], why: 'The shop with 40 has the line 20, 35, 28, 40. Pick 20, 28 and 40, or 35 in place of 28. For 50 it is 20, 35, 50. The line of 25 is 20, 15, 30, 25, and no three of them rise.' },
    { in: { root: [8, 8, 11, null, 3] }, out: [1, 1, 2, 1], why: 'Equal sales do not rise. On the right 8 and 11 do.' },
    { in: { root: [6, 1, null, 4, null, 2, 9] }, out: [1, 1, 2, 2, 3], why: 'The row need not begin at the first shop: from 6, 1, 4, 9 take the last three.' },
  ],
  limits: [
    { is: '1 to 100,000 shops', so: 'Looking back at the whole line of every shop can take 5 billion steps. A binary search takes about 17 steps for each shop, and that is quick enough.' },
    { is: 'Up to 100,000 levels', so: 'Each shop may have founded only one. A recursion would be just as deep, so keep a stack of your own.', met: ({ root }) => root.length >= 100000 && levels(root) === 100000 },
    { is: 'Sales from 0 to 1,000,000,000', so: 'Each value fits into 32 bits. There are too many possible values for a table that is as long as the largest one.' },
  ],
  hints: [
    'Forget the tree and take a single line. For each length, which last value would you like a rising row to have, so that as many other shops as possible can follow?',
    'Keep a list with the smallest last value for the lengths 1, 2, 3 and so on. How many entries change when one more shop comes?',
    'At a shop with two founded ones the line splits, and both sides need the list as it was here. Do you have to copy all of it, or is there less to remember?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'sales, below: how many you can pick' } },
    *steps({ root }) {
      const draw = (say, tone, notes = {}) => ({ say, tree: { cells: root, tone, notes } })
      yield draw('Each shop has one line. For the shop with 40 it goes from 20 over 35 and 28.', { now: [7], pair: [0, 1, 3] })
      yield draw('20, 28 and 40 rise. So 3 shops can be picked here, and the 35 is left out.', { good: [0, 3, 7], gone: [1] }, { 7: '3' })
      yield draw('35 and 28 cannot both be in it: 28 comes later and is smaller.', { bad: [1, 3], pair: [0, 7] }, { 7: '3' })
      yield draw('50 has another line: 20, 35, 50. What was founded beside it does not count.', { good: [0, 1, 4], gone: [3, 7] }, { 7: '3', 4: '3' })
      yield draw('For 25 the line is 20, 15, 30, 25. Two can be picked, and 25 itself need not be one of them.', { good: [2, 6], kept: [0], now: [11] }, { 7: '3', 4: '3', 11: '2' })
      yield draw('The answers of all shops, level by level: 1, 2, 1, 2, 3, 2, 3, 2.', { good: [0, 1, 2, 3, 4, 6, 7, 11] }, { 0: '1', 1: '2', 2: '1', 3: '2', 4: '3', 6: '2', 7: '3', 11: '2' })
    },
  },
  hidden: [
    { name: 'The first shop alone', in: { root: [7] }, breaks: 'Starting to count at 0. One shop is a row of length 1.' },
    { name: 'The same sales everywhere', in: { root: [5, 5, 5, 5] }, breaks: 'Searching for the first larger value instead of the first one that is not smaller. Then equal sales count as rising.', catches: ['Counts equal sales as rising'] },
    { name: 'Two shops founded by one', in: { root: [10, 20, 30] }, breaks: 'Keeping the list when you go to the other side. 20 and 30 are not in the same line, so nobody can pick three.', catches: ['Never repairs the list'] },
    { name: 'A value that was written over', in: { root: [10, 20, null, 12, 15] }, breaks: 'Cutting the list back to its old length only. 12 had written over the 20, and then 15 would be a third one.', catches: ['Repairs only the length', 'Never repairs the list'] },
    { name: 'Nothing sold at the end', in: { root: [3, 8, null, 0] }, breaks: 'Returning the longest row that ends at the shop itself. With 0 no row goes on, but 3 and 8 are still a good pick.', catches: ['Takes only rows that end at the shop'] },
    { name: 'The best shop came first', in: { root: [9, 2, null, 4, null, 6] }, breaks: 'Picking each new record. After 9 there is none, and the row 2, 4, 6 is missed.', catches: ['Picks every new record'] },
    { name: 'One bad year in between', in: { root: [1, 5, null, 3, null, 8] }, breaks: 'Starting again as soon as the sales fall. Leave out one shop, and 1, 5, 8 is a row of three.', catches: ['Starts again after a fall'] },
    { name: 'Smallest and largest sales', in: { root: [0, 1000000000, 999999999, null, null, 1000000000, 0] }, breaks: 'Marking free places with a value that a shop can have, like 0 or 1,000,000,000.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Small mistakes on the way back. The walk returns to another branch tens of thousands of times here.', catches: ['Never repairs the list', 'Repairs only the length', 'Takes only rows that end at the shop'] },
    { name: 'Largest size, one line by chance', size: 100000, make: (r, n) => { const sales = r.ints(n, 0, 1000000000); return { root: line(n, (i) => sales[i]) } }, breaks: 'Looking at the whole line again for every shop. There is only one shop in each level, so that adds up to 5 billion steps.', catches: ['look-back', 'Picks every new record'] },
    { name: 'Largest size, sales always rise', size: 100000, make: (r, n) => ({ root: line(n, (i) => i * 10000) }), want: ({ root }) => root.filter((v) => v !== null).map((v, i) => i + 1), breaks: 'Copying the list for every shop. It grows to 100,000 entries, and all copies together would be 5 billion.', catches: ['look-back'] },
    { name: 'Largest size, a shop beside each one', size: 100000, make: (r, n) => { const sales = r.ints(n, 0, 1000000000); return { root: comb(n, (i) => sales[i]) } }, breaks: 'Forgetting one repair. Every second shop founded nothing, and after each of them the list has to look as before.', catches: ['Never repairs the list', 'Repairs only the length', 'look-back'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ root: r.tree(n, 0, n > 9 ? r.pick([1000, 1000000000]) : 9) }),
  worst: (n) => ({ root: line(n, (i) => (i * 7919) % 100003) }),

  approaches: [
    {
      id: 'look-back',
      name: 'Look back at the whole line',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'h is the number of levels. Each shop looks at all shops of its line. With a few dozen levels that is nothing, with 100,000 it is 5 billion looks.',
      idea: [
        'Ask for one shop at a time: how long is the longest row that **ends here**? The shop picked before it must be above it in the line and have sold less. So look at all shops above, take the longest row among those with smaller sales, and add 1.',
        'The row for the answer may also end farther up. So the answer of a shop is the larger of two numbers: the answer of the shop that founded it, and the row that ends here.',
      ],
      right: 'A row that ends at this shop is either the shop alone, or a row that ends at a shop above with smaller sales, plus this one. All of these shops are done already, because the tree is read level by level. So no choice is left out. And any row in the line ends either at this shop or farther up.',
      use: 'When the tree has few levels. It can also tell which shops to pick, if each one remembers the shop it goes on from.',
      views: { tree: { type: 'tree', label: 'sales, below: row that ends here / answer' } },
      *steps({ root }) {
        const kids = kidsOf(root), above = root.map(() => -1), rise = [], best = [], notes = {}, done = []
        kids.forEach((k, i) => k.forEach((x) => { if (x !== null) above[x] = i }))
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, tree: { cells: root, tone, notes: { ...notes } } })
        for (const i of range(0, root.length).filter((x) => root[x] !== null)) {
          const way = []
          for (let a = above[i]; a >= 0; a = above[a]) way.push(a)
          const less = way.filter((a) => root[a] < root[i]), longest = Math.max(0, ...less.map((a) => rise[a])), from = less.filter((a) => rise[a] === longest)
          rise[i] = longest + 1
          best[i] = i ? Math.max(best[above[i]], rise[i]) : 1
          notes[i] = `${rise[i]} / ${best[i]}`
          yield draw(i ? ['climb', 'here', 'best'] : ['here', 'best'], !i ? `${root[i]} is the first shop. Its line has one shop, so the answer is 1.`
            : `${less.length ? `${root[i]}: above it, ${and(less.map((a) => root[a]))} sold less. The longest row there has ${longest}, so ${rise[i]} with this one.` : `Nobody above ${root[i]} sold less, so a new row begins here.`}${best[i] > rise[i] ? ` Farther up a row of ${best[i]} ends, and that stays the answer.` : ''}`, { now: [i], good: from, kept: way.filter((a) => !from.includes(a)) }, { longest })
          done.push(i)
        }
        yield draw('end', 'Every shop has its answer, the second number below it. Read them level by level.', { good: done })
        return done.map((i) => best[i])
      },
      code: {
        python: `
def longest_rises(root):
    shops, above, rise, best = [root], [-1], [], []
    for i, shop in enumerate(shops):
        longest, a = 0, above[i]
        while a >= 0:
            if shops[a].value < shop.value and rise[a] > longest:    #@ climb
                longest = rise[a]
            a = above[a]
        rise.append(longest + 1)                                     #@ here
        best.append(max(best[above[i]], rise[i]) if i > 0 else 1)    #@ best
        for founded in (shop.left, shop.right):
            if founded:
                shops.append(founded)
                above.append(i)
    return best                                                      #@ end
`,
        js: `
function longestRises(root) {
  const shops = [root], above = [-1], rise = [], best = [];
  for (let i = 0; i < shops.length; i++) {
    const shop = shops[i];
    let longest = 0;
    for (let a = above[i]; a >= 0; a = above[a]) {
      if (shops[a].value < shop.value && rise[a] > longest) {        //@ climb
        longest = rise[a];
      }
    }
    rise.push(longest + 1);                                          //@ here
    best.push(i > 0 ? Math.max(best[above[i]], rise[i]) : 1);        //@ best
    for (const founded of [shop.left, shop.right]) {
      if (!founded) continue;
      shops.push(founded);
      above.push(i);
    }
  }
  return best;                                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestRises(TreeNode root) {
    List<TreeNode> shops = new ArrayList<>(List.of(root));
    int[] above = new int[100001], rise = new int[100001], best = new int[100001];
    above[0] = -1;
    for (int i = 0; i < shops.size(); i++) {
      TreeNode shop = shops.get(i);
      int longest = 0;
      for (int a = above[i]; a >= 0; a = above[a]) {
        if (shops.get(a).value < shop.value && rise[a] > longest) {  //@ climb
          longest = rise[a];
        }
      }
      rise[i] = longest + 1;                                         //@ here
      best[i] = i > 0 ? Math.max(best[above[i]], rise[i]) : 1;       //@ best
      for (TreeNode founded : new TreeNode[] {shop.left, shop.right}) {
        if (founded == null) continue;
        above[shops.size()] = i;
        shops.add(founded);
      }
    }
    return Arrays.copyOf(best, shops.size());                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestRises(TreeNode* root) {
  vector<TreeNode*> shops = {root};
  vector<int> above = {-1}, rise, best;
  for (int i = 0; i < (int)shops.size(); i++) {
    TreeNode* shop = shops[i];
    int longest = 0;
    for (int a = above[i]; a >= 0; a = above[a]) {
      if (shops[a]->value < shop->value && rise[a] > longest) {      //@ climb
        longest = rise[a];
      }
    }
    rise.push_back(longest + 1);                                     //@ here
    best.push_back(i > 0 ? max(best[above[i]], rise[i]) : 1);        //@ best
    for (TreeNode* founded : {shop->left, shop->right}) {
      if (!founded) continue;
      shops.push_back(founded);
      above.push_back(i);
    }
  }
  return best;                                                       //@ end
}
`,
      },
    },
    {
      id: 'repair-one-place',
      name: 'Keep one list and repair it on the way back',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each shop there is one binary search, at most 17 steps, one write and later one repair. All shops share a single list, and each has to remember only one old value and one length.',
      idea: [
        'First a single line. Keep a list `ends`: its first entry is the smallest value with which a row of 1 shop can end, the second one is for rows of 2, and so on. The list always rises. A new shop goes to the first entry that is **not smaller** than its sales and writes its own there, or it makes the list one longer. The length of the list is the answer for this shop.',
        'Now the tree. Walk down one side, and the list fits the line you are in. But for the other side it has to look again as before. Since each shop has changed only one entry, it is enough to remember what stood there. When you leave the shop, write the old value back and set the old length.',
      ],
      right: 'The entry for k shops is the smallest possible end, so a row of k can go on with this shop exactly if that entry is smaller than its sales. The first entry that is not smaller is the one place where the shop improves something: for shorter rows it is no better, and longer ones cannot end here. And since every change is taken back in reverse order, the list at each shop depends only on the shops of its own line.',
      use: 'Whenever a walk through a tree needs something about the way from the root, and one step changes little of it: undo the step instead of copying everything.',
      views: { tree: { type: 'tree', label: 'sales, below: the answer' }, ends: { type: 'row', label: 'smallest end for each length, from 1 on', index: false } },
      *steps({ root }) {
        const kids = kidsOf(root), ends = [], saved = [], way = [], notes = {}, done = [], best = []
        const high = Math.min(levels(root), 10)
        let length = 0
        const draw = (at, say, tone, row, vars = {}) => ({ at, say, vars, tree: { cells: root, tone: { good: done.filter((i) => !way.includes(i) && !tone.now?.includes(i)), ...tone }, notes: { ...notes } }, ends: { cells: [...range(0, length).map((k) => ends[k]), ...Array(Math.max(0, high - length)).fill('')], tone: row } })
        yield draw('begin', 'No shop yet, so the list is empty. It has a place for each length from 1 on.', {}, {}, { length })
        function* visit(i) {
          let place = 0
          while (place < length && ends[place] < root[i]) place++
          saved.push([place, ends[place], length])
          const old = place < length ? ends[place] : null
          ends[place] = root[i]
          length = Math.max(length, place + 1)
          best[i] = length
          notes[i] = `${length}`
          const say = old === null ? `${root[i]} is larger than all ends, so ${length === 1 ? 'a row of 1 ends here' : `a row of ${length} ends here`}. The answer is ${length}.`
            : old === root[i] ? `${root[i]} stands there already and changes nothing. The list has ${length}, so the answer is ${length}.`
              : `${root[i]} is a smaller end than ${old} for a row of ${place + 1}. Keep ${old} in mind. The list has ${length}: the answer.`
          yield draw(['search', 'save', 'write', 'answer'], say, { now: [i], kept: [...way] }, { now: [place] }, { length })
          way.push(i)
          for (const k of kids[i]) if (k !== null) yield* visit(k)
          way.pop()
          done.push(i)
          const [at, before, was] = saved.pop()
          if (before !== undefined) ends[at] = before
          length = was
          if (way.length) yield draw('repair', was > at ? `Back from ${root[i]}: ${before === root[i] ? `${before} stays` : `write ${before} there again`}, as it was before.` : `Back from ${root[i]}: the list has only ${was} again.`, { now: [i], kept: [...way] }, was > at ? { good: [at] } : {}, { length })
        }
        yield* visit(0)
        yield draw('end', 'The walk is over. Every shop has the length that the list had there.', { good: done }, {}, { length })
        return range(0, root.length).filter((i) => root[i] !== null).map((i) => best[i])
      },
      code: {
        python: `
from bisect import bisect_left

def longest_rises(root):
    shops, founded = [root], []
    for shop in shops:
        next_ones = [x for x in (shop.left, shop.right) if x]
        founded.append(range(len(shops), len(shops) + len(next_ones)))
        shops += next_ones
    ends, length, saved = [0] * len(shops), 0, []            #@ begin
    answer, stack = [0] * len(shops), [0]
    while stack:
        i = stack.pop()
        if i < 0:
            place, old, length = saved.pop()                 #@ repair
            ends[place] = old                                #@ repair
            continue
        value = shops[i].value
        place = bisect_left(ends, value, 0, length)          #@ search
        saved.append((place, ends[place], length))           #@ save
        ends[place] = value                                  #@ write
        length = max(length, place + 1)                      #@ write
        answer[i] = length                                   #@ answer
        stack.append(-1)
        stack.extend(reversed(founded[i]))
    return answer                                            #@ end
`,
        js: `
function longestRises(root) {
  const shops = [root], first = [];
  for (let i = 0; i < shops.length; i++) {
    first.push(shops.length);
    if (shops[i].left) shops.push(shops[i].left);
    if (shops[i].right) shops.push(shops[i].right);
  }
  first.push(shops.length);
  const ends = new Array(shops.length).fill(0), saved = [], answer = [], stack = [0];
  let length = 0;                                            //@ begin
  while (stack.length > 0) {
    const i = stack.pop();
    if (i < 0) {
      const [place, old, before] = saved.pop();
      ends[place] = old;                                     //@ repair
      length = before;                                       //@ repair
      continue;
    }
    const value = shops[i].value;
    let place = 0, high = length;
    while (place < high) {                                   //@ search
      const middle = (place + high) >> 1;
      if (ends[middle] < value) place = middle + 1;
      else high = middle;
    }
    saved.push([place, ends[place], length]);                //@ save
    ends[place] = value;                                     //@ write
    length = Math.max(length, place + 1);                    //@ write
    answer[i] = length;                                      //@ answer
    stack.push(-1);
    for (let k = first[i + 1] - 1; k >= first[i]; k--) stack.push(k);
  }
  return answer;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestRises(TreeNode root) {
    List<TreeNode> shops = new ArrayList<>(List.of(root));
    List<Integer> first = new ArrayList<>();
    for (int i = 0; i < shops.size(); i++) {
      first.add(shops.size());
      if (shops.get(i).left != null) shops.add(shops.get(i).left);
      if (shops.get(i).right != null) shops.add(shops.get(i).right);
    }
    first.add(shops.size());
    int[] ends = new int[shops.size()], answer = new int[shops.size()];
    Deque<int[]> saved = new ArrayDeque<>();
    Deque<Integer> stack = new ArrayDeque<>(List.of(0));
    int length = 0;                                          //@ begin
    while (!stack.isEmpty()) {
      int i = stack.pop();
      if (i < 0) {
        int[] old = saved.pop();
        ends[old[0]] = old[1];                               //@ repair
        length = old[2];                                     //@ repair
        continue;
      }
      int value = shops.get(i).value, place = 0, high = length;
      while (place < high) {                                 //@ search
        int middle = (place + high) / 2;
        if (ends[middle] < value) place = middle + 1;
        else high = middle;
      }
      saved.push(new int[] {place, ends[place], length});    //@ save
      ends[place] = value;                                   //@ write
      length = Math.max(length, place + 1);                  //@ write
      answer[i] = length;                                    //@ answer
      stack.push(-1);
      for (int k = first.get(i + 1) - 1; k >= first.get(i); k--) stack.push(k);
    }
    return answer;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

vector<int> longestRises(TreeNode* root) {
  vector<TreeNode*> shops = {root};
  vector<int> first;
  for (int i = 0; i < (int)shops.size(); i++) {
    TreeNode* shop = shops[i];
    first.push_back(shops.size());
    if (shop->left) shops.push_back(shop->left);
    if (shop->right) shops.push_back(shop->right);
  }
  first.push_back(shops.size());
  vector<int> ends(shops.size()), answer(shops.size()), stack = {0};
  vector<array<int, 3>> saved;
  int length = 0;                                            //@ begin
  while (!stack.empty()) {
    int i = stack.back();
    stack.pop_back();
    if (i < 0) {
      auto [place, old, before] = saved.back();
      saved.pop_back();
      ends[place] = old;                                     //@ repair
      length = before;                                       //@ repair
      continue;
    }
    int value = shops[i]->value;
    int place = lower_bound(ends.begin(), ends.begin() + length, value) - ends.begin(); //@ search
    saved.push_back({place, ends[place], length});           //@ save
    ends[place] = value;                                     //@ write
    length = max(length, place + 1);                         //@ write
    answer[i] = length;                                      //@ answer
    stack.push_back(-1);
    for (int k = first[i + 1] - 1; k >= first[i]; k--) stack.push_back(k);
  }
  return answer;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never repairs the list',
      js: `
function longestRises(root) {
  const shops = [root], number = new Map([[root, 0]]), ends = [], answer = [], stack = [root];
  for (const shop of shops) for (const x of [shop.left, shop.right]) if (x) { number.set(x, shops.length); shops.push(x); }
  while (stack.length) {
    const shop = stack.pop();
    let place = 0, high = ends.length;
    while (place < high) { const m = (place + high) >> 1; if (ends[m] < shop.value) place = m + 1; else high = m; }
    ends[place] = shop.value;
    answer[number.get(shop)] = ends.length;
    if (shop.right) stack.push(shop.right);
    if (shop.left) stack.push(shop.left);
  }
  return answer;
}
`,
    },
    {
      name: 'Repairs only the length',
      js: `
function longestRises(root) {
  const shops = [root], number = new Map([[root, 0]]), ends = [], answer = [], stack = [[root, 0]];
  for (const shop of shops) for (const x of [shop.left, shop.right]) if (x) { number.set(x, shops.length); shops.push(x); }
  while (stack.length) {
    const [shop, length] = stack.pop();
    let place = 0, high = length;
    while (place < high) { const m = (place + high) >> 1; if (ends[m] < shop.value) place = m + 1; else high = m; }
    ends[place] = shop.value;
    const now = Math.max(length, place + 1);
    answer[number.get(shop)] = now;
    if (shop.right) stack.push([shop.right, now]);
    if (shop.left) stack.push([shop.left, now]);
  }
  return answer;
}
`,
    },
    {
      name: 'Counts equal sales as rising',
      js: `
function longestRises(root) {
  const shops = [root], number = new Map([[root, 0]]), ends = [], answer = [], stack = [[root, 0]], saved = [];
  for (const shop of shops) for (const x of [shop.left, shop.right]) if (x) { number.set(x, shops.length); shops.push(x); }
  while (stack.length) {
    const [shop, length] = stack.pop();
    if (!shop) { const [place, old] = saved.pop(); ends[place] = old; continue; }
    let place = 0, high = length;
    while (place < high) { const m = (place + high) >> 1; if (ends[m] <= shop.value) place = m + 1; else high = m; }
    saved.push([place, ends[place]]);
    ends[place] = shop.value;
    const now = Math.max(length, place + 1);
    answer[number.get(shop)] = now;
    stack.push([null, 0]);
    if (shop.right) stack.push([shop.right, now]);
    if (shop.left) stack.push([shop.left, now]);
  }
  return answer;
}
`,
    },
    {
      name: 'Takes only rows that end at the shop',
      js: `
function longestRises(root) {
  const shops = [root], above = [-1], rise = [];
  for (let i = 0; i < shops.length; i++) {
    let longest = 0;
    for (let a = above[i]; a >= 0; a = above[a]) if (shops[a].value < shops[i].value && rise[a] > longest) longest = rise[a];
    rise.push(longest + 1);
    for (const x of [shops[i].left, shops[i].right]) if (x) { shops.push(x); above.push(i); }
  }
  return rise;
}
`,
    },
    {
      name: 'Picks every new record',
      js: `
function longestRises(root) {
  const shops = [[root, -1, 0]], answer = [];
  for (const [shop, most, many] of shops) {
    const now = shop.value > most ? many + 1 : many, top = Math.max(most, shop.value);
    answer.push(now);
    if (shop.left) shops.push([shop.left, top, now]);
    if (shop.right) shops.push([shop.right, top, now]);
  }
  return answer;
}
`,
    },
    {
      name: 'Starts again after a fall',
      js: `
function longestRises(root) {
  const shops = [[root, -1, 0, 0]], answer = [];
  for (const [shop, before, run, best] of shops) {
    const now = shop.value > before ? run + 1 : 1, most = Math.max(best, now);
    answer.push(most);
    if (shop.left) shops.push([shop.left, shop.value, now, most]);
    if (shop.right) shops.push([shop.right, shop.value, now, most]);
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the list along to the other side', text: 'After the left branch the list still holds values of shops that are not in the line of the right branch. Each of them has to be taken out again, in reverse order.', wrong: 'Never repairs the list', shows: { root: [14, 17, 40] } },
    { title: 'Restoring only the length', text: 'If a shop wrote over an entry, the list did not get longer, and its length alone tells nothing about the change. The old value has to come back as well.', wrong: 'Repairs only the length', shows: { root: [3, 9, null, 5, 7] } },
    { title: 'Forgetting that the last shop may be left out', text: 'The row that ends at a shop can be shorter than one that ended farther up. The answer never gets smaller on the way down.', wrong: 'Takes only rows that end at the shop', shows: { root: [2, 6, null, 1] } },
    { title: 'Searching for the first larger end', text: 'With a search for the first entry that is larger, a shop with equal sales is put behind its equal. Look for the first entry that is equal or larger.', wrong: 'Counts equal sales as rising', shows: { root: [12, 12] } },
  ],
  questions: [
    { q: 'Is the list itself a row that you could pick?', a: 'Not always. In the first example the list at 25 is 15, 25, and that is a pick. But in a line 20, 35, 15 it would hold 15 and 35, and there 35 comes before 15. Only its length is the answer.' },
    { q: 'Why is one old value enough for the repair?', a: 'A shop changes a single entry and maybe the length. Everything below it has been taken back before you leave it. So you find the list just as the shop left it, and two numbers bring back what was there before.' },
    { q: 'Could each shop keep a copy of the list instead?', a: 'Yes, and with few levels it works. In one long line with rising sales the copies have 1, 2, 3 and up to 100,000 entries, together 5 billion. That is too much memory and too much time.' },
    { q: 'How would you find the shops of a best row?', a: 'Keep in the list which shop wrote the entry, and let each new shop remember the one in the place before its own. From the shop that made the list longest you can then follow these notes upwards.' },
  ],
  related: ['longest-increasing-subsequence', 'all-paths-with-a-given-sum', 'depth-of-a-binary-tree'],
}
