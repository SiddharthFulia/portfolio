const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const chip = (xs) => xs.join(' ')
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const signs = (n) => (n === 1 ? '1 sign' : `${n} signs`)
const countOf = (tiles) => { const count = new Map(); for (const x of tiles) count.set(x, (count.get(x) ?? 0) + 1); return count }

// A tree of beginnings: next(path) names what can come behind one, label(x) what stands in the circle.
function treeOf(length, next, label) {
  const cells = ['start'], kids = [[]], at = { '': 0 }
  let leaves = 0
  const open = (path) => {
    if (path.length === length) { leaves++; return }
    for (const x of next(path)) {
      const id = cells.push(label(x)) - 1, longer = [...path, x]
      kids.push([]); kids[at[path.join()]].push(id); at[longer.join()] = id
      open(longer)
    }
  }
  open([])
  return { cells, kids, at, leaves }
}
// Up to eight ends fit a phone. Of a larger tree only the branches beside the current path are drawn.
function drawTree({ cells, kids, at, leaves }, path, tone, done, bad = []) {
  const way = Array.from({ length: path.length + 1 }, (_, n) => at[path.slice(0, n).join()])
  const shown = leaves > 8 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids
  const there = new Set([0, ...shown.flat()]), see = (ids) => ids.filter((id) => there.has(id))
  return { cells, kids: shown, tone: { kept: see(done), gone: see(bad), [tone]: way.slice(1) } }
}

export default {
  rank: 326,
  title: 'Arrangements of a list with equal values',
  known: ['permutations of a multiset'],
  also: ['permutations with duplicates', 'permutations ii', 'unique permutations'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'hash map', 'hash set'],
  topics: ['stacks', 'hash-tables'],
  about: 'List every different order of a list in which some values are equal, and each order only once.',

  task: [
    'A box holds tiles with one digit each, for the sign beside a front door. `tiles` names the digits, and some of them can be in the box several times. All tiles go onto the sign, side by side. Tiles with the same digit look exactly alike.',
    'Return every different sign that can be laid, each as a list of digits from left to right. If you swap two equal tiles, the sign stays the same, so it is listed only once. A sign may begin with 0, and the signs can come in any order.',
  ],
  call: {
    name: 'differentSigns',
    takes: { tiles: { type: 'int[]', label: 'Tiles', min: 0, max: 9, least: 1, upTo: 7, most: 4 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { tiles: [7, 1, 7] }, out: [[7, 1, 7], [7, 7, 1], [1, 7, 7]], why: 'The 1 can be in the middle, at the end or at the front. The two others are filled with a 7 each time.' },
    { in: { tiles: [3, 8, 8, 3] }, out: [[3, 8, 8, 3], [3, 8, 3, 8], [3, 3, 8, 8], [8, 3, 8, 3], [8, 3, 3, 8], [8, 8, 3, 3]], why: 'Choose the two places for the 3, and the sign is fixed. There are 6 ways to choose 2 of 4 places.' },
    { in: { tiles: [2, 2, 2] }, out: [[2, 2, 2]], why: 'Whichever tile comes first, the sign reads 2 2 2.' },
  ],
  limits: [
    { is: '1 to 7 tiles', so: '7 different digits make 5,040 signs. If one digit is there 7 times, it is a single one.' },
    { is: 'Digits from 0 to 9', so: 'The digits come in any order, and equal ones need not lie side by side in the list.' },
  ],
  hints: [
    'Lay all orders of 7, 1, 7 on paper as if the two 7 had different colours. Which of them become equal without the colours?',
    'At the first place you try the first 7, and later the second 7. What can follow in both cases?',
    'It does not matter which 7 you take, only that one is taken. What do you have to know about the box, then, instead of which tiles are used?',
  ],
  asks: {
    views: { box: { type: 'row', label: 'tiles in the box', index: false }, sign: { type: 'row', label: 'the sign', index: false }, found: { type: 'set', label: 'different signs' } },
    *steps({ tiles }) {
      const all = ['7 1 7', '7 7 1', '1 7 7']
      const draw = (say, sign, tone, n, good = []) => ({ say, box: { cells: tiles }, sign: { cells: sign, tone }, found: { cells: all.slice(0, n), tone: { good } } })
      yield draw('Three tiles are in the box: 7, 1 and another 7. Which signs can be laid with them?', ['', '', ''], {}, 0)
      yield draw('All three side by side make a sign. This is one.', [7, 1, 7], { good: [0, 1, 2] }, 1, ['7 1 7'])
      yield draw('Swap the two tiles with a 7. Nobody can see a difference, so this is not a new sign.', [7, 1, 7], { bad: [0, 2] }, 1)
      yield draw('A tile left in the box is not allowed. Every sign uses all three.', [7, 1, ''], { bad: [2] }, 1)
      yield draw('With the 1 at the end or at the front there are two more. Return these three signs.', [1, 7, 7], { good: [0, 1, 2] }, 3, all)
    },
  },
  hidden: [
    { name: 'One tile', in: { tiles: [0] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All different', in: { tiles: [5, 0, 9] }, breaks: 'Code that does not put the tile back into the box.', catches: ['Does not put the tile back into the box'] },
    { name: 'A single one among equals', in: { tiles: [4, 4, 6, 4] }, breaks: 'Code that compares with the left neighbour in an unsorted list.', catches: ['Lists a sign once for each way to lay the tiles', 'Never lays a digit that is on the sign already', 'Compares with the left neighbour in an unsorted list', 'Does not put the tile back into the box'] },
    { name: 'Two pairs and one more', in: { tiles: [1, 2, 3, 2, 1] }, breaks: 'Code that lists a sign once for each way to lay the tiles.', catches: ['Lists a sign once for each way to lay the tiles', 'Never lays a digit that is on the sign already', 'Compares with the left neighbour in an unsorted list', 'Does not put the tile back into the box'] },
    { name: 'Three digits on seven tiles', in: { tiles: [9, 0, 9, 5, 0, 9, 5] }, breaks: 'Code that never lays a digit that is on the sign already.', catches: ['Lists a sign once for each way to lay the tiles', 'Never lays a digit that is on the sign already', 'Compares with the left neighbour in an unsorted list', 'Does not put the tile back into the box'] },
    { name: 'Seven times the same', in: { tiles: [6, 6, 6, 6, 6, 6, 6] }, breaks: 'Code that lists a sign once for each way to lay the tiles, or that never lays a digit that is on the sign already.', catches: ['Lists a sign once for each way to lay the tiles', 'Never lays a digit that is on the sign already'] },
    { name: 'Seven different digits', in: { tiles: [3, 1, 4, 0, 5, 9, 2] }, breaks: 'Code that does not put the tile back into the box.', catches: ['Does not put the tile back into the box'] },
  ],
  same: 'any order',
  random: (r) => ({ tiles: r.ints(r.int(1, 4), 0, r.pick([1, 2, 9])) }),

  approaches: [
    {
      id: 'throw-out-repeats',
      name: 'Lay all orders, keep one of each',
      time: 'O(n · n!)', space: 'O(n · n!)',
      cost: 'n tiles have 1 · 2 · … · n orders, written n!, and copying one takes n steps. Equal tiles save nothing here: seven times the same digit still means 5,040 orders, for a single sign.',
      idea: [
        'Think of a small number on the back of each tile, its place in the list. Now all tiles are different, and you can lay every order: at each place try every tile that is not on the sign yet, go on, and take it back again.',
        'Seen from the front some of these signs are equal. Put each finished sign into a set, which keeps only one of every kind.',
      ],
      right: 'Every sign can be laid with some choice of tiles, and all choices are tried, so the set gets every sign at least once. It stores equal ones only once. What it looks at is the digits on the front, and exactly these decide whether two signs are the same.',
      use: 'To check another solution, or when hardly anything repeats. The set has to hold every sign, and most of the work is lost if many tiles are equal.',
      views: { tiles: { type: 'row', label: 'tiles, coloured when on the sign' }, tree: { type: 'tree', label: 'which tile comes next' }, seen: { type: 'set', label: 'different signs' } },
      *steps({ tiles }) {
        const n = tiles.length, path = [], done = [], repeated = [], seen = new Map()
        const tree = treeOf(n, (p) => tiles.map((_, i) => i).filter((i) => !p.includes(i)), (i) => tiles[i])
        const sign = () => path.map((i) => tiles[i])
        const draw = (at, say, tone, chips = {}) => ({ at, say, vars: { sign: sign() }, tiles: { cells: tiles, tone: { [tone]: [...path] } }, tree: drawTree(tree, path, tone, done, repeated), seen: { cells: [...seen.keys()], tone: chips } })
        yield draw('begin', `We look for every different sign. Tell the ${n === 1 ? 'tile' : `${n} tiles`} apart by place 0${n > 1 ? ` to ${n - 1}` : ''}, and lay them in every order. sign is what lies there so far.`, 'now')
        let orders = 0
        function* lay() {
          if (path.length === n) return
          for (let i = 0; i < n; i++) {
            if (path.includes(i)) continue
            path.push(i)
            // The last tile has no choice, so it is laid in the same step.
            const last = path.length === n - 1 ? tiles.findIndex((_, j) => !path.includes(j)) : -1
            if (last >= 0) path.push(last)
            if (path.length === n) {
              const key = chip(sign()), known = seen.has(key)
              orders++
              seen.set(key, sign())
              const what = last >= 0 ? `Lay the ${tiles[i]} from place ${i}, then the ${tiles[last]} is left.` : `Lay the ${tiles[i]}.`
              yield draw(['lay', 'keep'], known ? `${what} ${key} lies there again, only with equal tiles swapped. The set has it already.` : `${what} ${key} is new.`, known ? 'bad' : 'good', { [known ? 'bad' : 'good']: [key] })
              for (let m = path.length; m >= (last >= 0 ? n - 1 : n); m--) (known ? repeated : done).push(tree.at[path.slice(0, m).join()])
              if (last >= 0) path.pop()
            } else {
              const twin = path.length === 1 && tiles.indexOf(tiles[i]) < i
              yield draw('lay', twin ? `Take the tiles back and begin with the ${tiles[i]} from place ${i}. It looks like the one from place ${tiles.indexOf(tiles[i])}, so the same signs will come out.` : `${path.length === 1 && i ? 'Take the tiles back and begin with' : 'Lay'} the ${tiles[i]} from place ${i}. ${n - path.length} tiles are left for what follows.`, 'now')
              yield* lay()
              done.push(tree.at[path.join()])
            }
            path.pop()
          }
        }
        yield* lay()
        yield draw('end', `${orders === 1 ? '1 order' : `${orders} orders`} laid, ${signs(seen.size)} kept.${orders > seen.size ? ` Each sign came ${times(orders / seen.size)}.` : ''}`, 'now', { good: [...seen.keys()] })
        return [...seen.values()]
      },
      code: {
        python: `
def different_signs(tiles):
    seen = set()
    sign = []                                    #@ begin
    used = [False] * len(tiles)

    def lay():
        if len(sign) == len(tiles):
            seen.add(tuple(sign))                #@ keep
            return
        for i, digit in enumerate(tiles):
            if used[i]:
                continue
            used[i] = True
            sign.append(digit)                   #@ lay
            lay()
            sign.pop()
            used[i] = False

    lay()
    return [list(sign) for sign in seen]         #@ end
`,
        js: `
function differentSigns(tiles) {
  const seen = new Map();
  const sign = [];                               //@ begin
  const used = Array(tiles.length).fill(false);

  function lay() {
    if (sign.length === tiles.length) {
      seen.set(sign.join(), [...sign]);          //@ keep
      return;
    }
    for (let i = 0; i < tiles.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      sign.push(tiles[i]);                       //@ lay
      lay();
      sign.pop();
      used[i] = false;
    }
  }

  lay();
  return [...seen.values()];                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> differentSigns(int[] tiles) {
    Set<List<Integer>> seen = new HashSet<>();
    lay(tiles, new boolean[tiles.length], new ArrayList<>(), seen);   //@ begin
    return new ArrayList<>(seen);                //@ end
  }

  static void lay(int[] tiles, boolean[] used, List<Integer> sign,
                  Set<List<Integer>> seen) {
    if (sign.size() == tiles.length) {
      seen.add(new ArrayList<>(sign));           //@ keep
      return;
    }
    for (int i = 0; i < tiles.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      sign.add(tiles[i]);                        //@ lay
      lay(tiles, used, sign, seen);
      sign.remove(sign.size() - 1);
      used[i] = false;
    }
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

void lay(const vector<int>& tiles, vector<bool>& used, vector<int>& sign,
         set<vector<int>>& seen) {
  if (sign.size() == tiles.size()) {
    seen.insert(sign);                           //@ keep
    return;
  }
  for (size_t i = 0; i < tiles.size(); i++) {
    if (used[i]) continue;
    used[i] = true;
    sign.push_back(tiles[i]);                    //@ lay
    lay(tiles, used, sign, seen);
    sign.pop_back();
    used[i] = false;
  }
}

vector<vector<int>> differentSigns(const vector<int>& tiles) {
  set<vector<int>> seen;
  vector<int> sign;                              //@ begin
  vector<bool> used(tiles.size(), false);
  lay(tiles, used, sign, seen);
  return vector<vector<int>>(seen.begin(), seen.end());   //@ end
}
`,
      },
    },
    {
      id: 'count-the-copies',
      name: 'Count the copies, try each digit once per place',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'If all digits differ, the number of signs is n!, and nothing is saved. A pair of equal digits halves it, three equal ones divide it by 6. Seven tiles with three, two and two equal digits make 210 signs, not 5,040.',
      idea: [
        'Which of the equal tiles you take cannot be seen. So do not ask which tiles are used, but how many of each digit are still in the box.',
        'Fill the sign from the left. At each place try every digit that is still in the box, but each digit only once, however many copies there are. Take one copy out, go on with the next place, and put it back afterwards.',
      ],
      right: 'A sign says for each place which digit stands there. The search tries each possible digit at each place once, so every sign has exactly one way through the tree. Two different ways part at some place with two different digits, and the signs differ there. So nothing comes twice, and no set is needed.',
      use: 'Whenever things repeat and order counts: letters of a word, coloured beads, shifts of a week. The count also tells at once when a digit has run out.',
      views: { count: { type: 'map', label: 'copies still in the box' }, tree: { type: 'tree', label: 'which digit comes next' }, found: { type: 'set', label: 'signs' } },
      *steps({ tiles }) {
        const n = tiles.length, count = countOf(tiles), sign = [], done = [], found = []
        const tree = treeOf(n, (p) => { const left = countOf(tiles); for (const x of p) left.set(x, left.get(x) - 1); return [...left].filter(([, c]) => c).map(([x]) => x) }, (x) => x)
        const draw = (at, say, tone, good = [], digit) => ({ at, say, vars: { sign: [...sign] }, count: { pairs: count, tone: { now: digit === undefined ? [] : [digit] } }, tree: drawTree(tree, sign, tone, done), found: { cells: found.map(chip), tone: { good } } })
        yield draw('count', `count says how many tiles of each digit are in the box: ${spoken([...count].map(([x, c]) => `the ${x} ${times(c)}`))}. sign is what we have laid so far, nothing yet.`, 'now')
        const several = [...count].find(([, c]) => c > 1)
        yield draw('try', several
          ? `The first place: try each digit in the box once. There are ${several[1]} tiles with a ${several[0]}, but one branch for them is enough, they all look alike.`
          : 'The first place: try each digit in the box once. Here no digit repeats, so every tile gets a branch.', 'now')
        function* lay() {
          let before = null
          for (const digit of count.keys()) {
            if (!count.get(digit)) continue
            count.set(digit, count.get(digit) - 1)
            sign.push(digit)
            const back = before === null ? '' : `Step back to place ${sign.length - 1}: the ${before} there goes into the box again. `
            const left = [...count].filter(([, c]) => c)
            if (sign.length === n) {
              found.push([...sign])
              yield draw(['take', 'full'], `${back}Lay the ${digit}. The box is empty, so ${chip(sign)} is finished: write it down.`, 'good', [chip(sign)], digit)
            } else yield draw('take', `${back}Lay ${back ? 'the' : 'a'} ${digit}. ${left.length === 1 ? `Only the ${left[0][0]} is left in the box, so there is one way on` : `${spoken(left.map(([x]) => `the ${x}`)).replace(/^t/, 'T')} are still in the box, so ${left.length} branches follow`}.`, 'now', [], digit)
            yield* lay()
            done.push(tree.at[sign.join()])
            sign.pop()
            count.set(digit, count.get(digit) + 1)
            before = digit
          }
        }
        yield* lay()
        let orders = 1
        for (let i = 2; i <= n; i++) orders *= i
        yield draw('end', `Every digit has had its turn at every place: ${signs(found.length)}, each laid once.${orders > found.length ? ` Told apart, the tiles would have had ${orders} orders.` : ''}`, 'now', found.map(chip))
        return found
      },
      code: {
        python: `
from collections import Counter

def different_signs(tiles):
    count = Counter(tiles)                       #@ count
    signs = []
    sign = []

    def lay():
        if len(sign) == len(tiles):
            signs.append(sign[:])                #@ full
            return
        for digit in count:                      #@ try
            if count[digit] == 0:
                continue
            count[digit] -= 1
            sign.append(digit)                   #@ take
            lay()
            sign.pop()
            count[digit] += 1

    lay()
    return signs                                 #@ end
`,
        js: `
function differentSigns(tiles) {
  const count = new Map();
  for (const x of tiles) count.set(x, (count.get(x) ?? 0) + 1);   //@ count
  const signs = [], sign = [];

  function lay() {
    if (sign.length === tiles.length) {
      signs.push([...sign]);                     //@ full
      return;
    }
    for (const digit of count.keys()) {          //@ try
      if (count.get(digit) === 0) continue;
      count.set(digit, count.get(digit) - 1);
      sign.push(digit);                          //@ take
      lay();
      sign.pop();
      count.set(digit, count.get(digit) + 1);
    }
  }

  lay();
  return signs;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> differentSigns(int[] tiles) {
    int[] count = new int[10];
    for (int x : tiles) count[x]++;              //@ count
    List<List<Integer>> signs = new ArrayList<>();
    lay(count, tiles.length, new ArrayList<>(), signs);
    return signs;                                //@ end
  }

  static void lay(int[] count, int n, List<Integer> sign, List<List<Integer>> signs) {
    if (sign.size() == n) {
      signs.add(new ArrayList<>(sign));          //@ full
      return;
    }
    for (int digit = 0; digit < 10; digit++) {   //@ try
      if (count[digit] == 0) continue;
      count[digit]--;
      sign.add(digit);                           //@ take
      lay(count, n, sign, signs);
      sign.remove(sign.size() - 1);
      count[digit]++;
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void lay(vector<int>& count, size_t n, vector<int>& sign, vector<vector<int>>& signs) {
  if (sign.size() == n) {
    signs.push_back(sign);                       //@ full
    return;
  }
  for (int digit = 0; digit < 10; digit++) {     //@ try
    if (count[digit] == 0) continue;
    count[digit]--;
    sign.push_back(digit);                       //@ take
    lay(count, n, sign, signs);
    sign.pop_back();
    count[digit]++;
  }
}

vector<vector<int>> differentSigns(const vector<int>& tiles) {
  vector<int> count(10, 0);
  for (int x : tiles) count[x]++;                //@ count
  vector<vector<int>> signs;
  vector<int> sign;
  lay(count, tiles.size(), sign, signs);
  return signs;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists a sign once for each way to lay the tiles',
      js: `
function differentSigns(tiles) {
  const signs = [], sign = [], used = [];
  const lay = () => {
    if (sign.length === tiles.length) { signs.push([...sign]); return; }
    for (let i = 0; i < tiles.length; i++) {
      if (used[i]) continue;
      used[i] = true; sign.push(tiles[i]); lay(); sign.pop(); used[i] = false;
    }
  };
  lay();
  return signs;
}
`,
    },
    {
      name: 'Never lays a digit that is on the sign already',
      js: `
function differentSigns(tiles) {
  const signs = [], sign = [];
  const lay = () => {
    if (sign.length === tiles.length) { signs.push([...sign]); return; }
    for (const digit of tiles) {
      if (sign.includes(digit)) continue;
      sign.push(digit); lay(); sign.pop();
    }
  };
  lay();
  return signs;
}
`,
    },
    {
      name: 'Compares with the left neighbour in an unsorted list',
      js: `
function differentSigns(tiles) {
  const signs = [], sign = [], used = [];
  const lay = () => {
    if (sign.length === tiles.length) { signs.push([...sign]); return; }
    for (let i = 0; i < tiles.length; i++) {
      if (used[i] || (i > 0 && tiles[i] === tiles[i - 1] && !used[i - 1])) continue;
      used[i] = true; sign.push(tiles[i]); lay(); sign.pop(); used[i] = false;
    }
  };
  lay();
  return signs;
}
`,
    },
    {
      name: 'Does not put the tile back into the box',
      js: `
function differentSigns(tiles) {
  const count = new Map(), signs = [], sign = [];
  for (const x of tiles) count.set(x, (count.get(x) ?? 0) + 1);
  const lay = () => {
    if (sign.length === tiles.length) { signs.push([...sign]); return; }
    for (const digit of count.keys()) {
      if (!count.get(digit)) continue;
      count.set(digit, count.get(digit) - 1); sign.push(digit); lay(); sign.pop();
    }
  };
  lay();
  return signs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Marking tiles instead of counting digits', text: 'Marks on the places tell equal tiles apart, and each sign comes once for every way to swap them. Two tiles with a 2 then give the sign 2 2 twice.', wrong: 'Lists a sign once for each way to lay the tiles', shows: { tiles: [2, 2] } },
    { title: 'Forbidding a digit that is there already', text: 'That is the rule for a list without repeats. Here the second 7 is a tile of its own and has to find its place, or no sign is ever finished.', wrong: 'Never lays a digit that is on the sign already', shows: { tiles: [7, 1, 7] } },
    { title: 'Skipping neighbours without sorting', text: 'Another good way skips a tile when its left twin is still in the box. It works only if equal tiles lie side by side, so sort first. With 7, 1, 7 the twins are not neighbours, and signs come twice.', wrong: 'Compares with the left neighbour in an unsorted list', shows: { tiles: [7, 1, 7] } },
    { title: 'Forgetting the way back', text: 'After the call the tile has to leave the sign and the count has to go up again. Without that the box is empty after the first sign, and nothing else is found.', wrong: 'Does not put the tile back into the box', shows: { tiles: [5, 0, 9] } },
  ],
  questions: [
    { q: 'How many different orders are there?', a: 'Begin with 1 · 2 · … · n for all tiles. For each digit divide by the same product up to its number of copies, because its copies can swap places without a visible change. For 7, 1, 7 that is 6 / 2 = 3, and for 3, 8, 8, 3 it is 24 / (2 · 2) = 6.' },
    { q: 'Can I use a sorted list with marks instead of counts?', a: 'Yes. Sort the tiles, and skip a tile if its left neighbour has the same digit and is not used at the moment. Then equal tiles are always laid from left to right, which leaves one of their orders. Counting says the same with less to think about.' },
    { q: 'What is the difference to a list without equal values?', a: 'There, “is this number used” and “is this place used” mean the same. With equal values they do not, and the second question makes repeats. Counting copies covers both kinds of list.' },
    { q: 'How do I get the signs in order of size?', a: 'Go through the digits from small to large at each place. The signs then come out in dictionary order by themselves, and nothing has to be sorted at the end.' },
  ],
  related: ['all-arrangements-of-a-list', 'selections-with-equal-values', 'all-selections-of-a-list'],
}
