const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 507,
  title: 'Three numbers that rise',
  also: ['increasing triplet subsequence', 'rising triple', 'increasing subsequence of length three'],
  level: 'easy',
  sections: ['greedy'],
  tags: ['greedy', 'dynamic programming'],
  topics: ['dp-lis', 'arrays'],
  about: 'Are there three trees along a path, each taller than the one before, so that three lanterns can hang higher and higher?',

  task: [
    'You want to hang three lanterns into the tops of trees along a path. Whoever walks the path should see each lantern hang higher than the one before. `trees` lists the heights of the trees in the order of the path.',
    'Return true if there are three trees, one after the other along the path, of which each is taller than the one before. Other trees may stand between them. Return false if there are none.',
  ],
  call: {
    name: 'canHang',
    takes: { trees: { type: 'int[]', label: 'Heights of the trees', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'bool',
  },
  examples: [
    { in: { trees: [7, 5, 9, 6, 2, 8] }, out: true, why: '5, 6 and 8 rise. The 9 and the 2 stand between them, and that does not matter.' },
    { in: { trees: [7, 4, 8, 3, 8, 1] }, out: false, why: '4 and 8 rise, but then comes only another 8, and equal heights do not rise.' },
    { in: { trees: [6, 9, 3, 4] }, out: false, why: '6, 9 rises and 3, 4 rises. No third tree is taller than the second one of a pair.' },
  ],
  limits: [
    { is: '1 to 100,000 trees', so: 'There are more than 100 million million ways to choose three of them. One walk along the path has to do.' },
    { is: 'Heights from 1 to 1,000,000', so: 'Only taller or not taller matters.' },
  ],
  hints: [
    'Suppose you stand at the tree that is to carry the second lantern. What would you like to know about the trees before it, and about those after it?',
    'You walk along and have found a pair that rises. Now another pair comes up. Which of the two is worth remembering?',
    'Two numbers are enough: the lowest tree so far, and the lowest height at which a rising pair has ended so far.',
  ],
  asks: {
    views: { trees: { type: 'row', label: 'trees along the path', bars: true } },
    *steps({ trees }) {
      const draw = (say, tone = {}) => ({ say, trees: { cells: trees, tone } })
      yield draw('Six trees stand along a path. You walk from left to right and want to see three lanterns, each higher than the last.')
      yield draw('7 and 9 rise, but behind the 9 there is no tree that is taller still.', { pair: [0], bad: [2] })
      yield draw('2, 5, 6 does not count. The 2 stands behind the other two, and the order along the path is fixed.', { bad: [4], pair: [1, 3] })
      yield draw('5, 6, 8 is what we are looking for. Trees may stand in between.', { good: [1, 3, 5] })
      yield draw('The question is only whether there are three such trees. Here: true.', { good: [1, 3, 5] })
    },
  },
  cases: [
    { name: 'Only two trees', in: { trees: [3, 9] } },
    { name: 'All of the same height', in: { trees: [5, 5, 5, 5] } },
    { name: 'Lower and lower', in: { trees: [9, 7, 4, 2] } },
    { name: 'Three in a row', in: { trees: [1, 2, 3] } },
    { name: 'A lower start in the middle of it', in: { trees: [4, 6, 1, 7] } },
    { name: 'A lower start that leads nowhere', in: { trees: [5, 8, 1, 6] } },
    { name: 'Two of the three are equal', in: { trees: [3, 3, 6, 6] } },
    { name: 'The first tree is too tall', in: { trees: [9, 4, 6, 3, 8] } },
    { name: 'A step down between each two', in: { trees: [4, 9, 6, 7, 5] } },
    { name: 'Lowest and tallest', in: { trees: [1000000, 1, 500000, 1000000] } },
    { name: 'A single tree', in: { trees: [5] } },
  ],
  large: [1000, 100000],
  random: (r, n = null) => (n ? { trees: range(0, n).map((i) => (n - i) * 2 + r.int(1, 2)) } : { trees: r.ints(r.int(1, 8), 1, r.pick([5, 9, 20])) }),
  worst: (n) => ({ trees: range(0, n).map((i) => (i < n / 2 ? n / 2 - i + 1 : 2 * n - i)).map(Math.floor) }),

  approaches: [
    {
      id: 'try-all-threes',
      name: 'Try all threes',
      time: 'O(n³)', space: 'O(1)',
      cost: 'If half of the trees are low, the other half tall and no three rise, each rising pair is followed to the end of the path.',
      idea: [
        'Take each tree as the first one. Take each taller tree behind it as the second one. Then look for a third one, behind the second and taller again.',
        'The first three you find decide the question. Only if there are none do you have to go through everything.',
      ],
      right: 'All pairs that rise are looked at, and for each of them all trees behind it. Three trees that rise begin with such a pair, so they cannot be missed.',
      use: 'For a handful of trees. With 1,000 trees it can already take more than 60 million looks.',
      views: { trees: { type: 'row', label: 'trees', bars: true } },
      *steps({ trees }) {
        const n = trees.length
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, trees: { cells: trees, tone } })
        for (let i = 0; i < n; i++) {
          const taller = range(i + 1, n).filter((j) => trees[j] > trees[i])
          if (!taller.length) { yield draw('first', `First ${trees[i]}: ${i === n - 1 ? 'nothing stands behind it' : 'no tree behind it is taller'}, so there is no second one.`, { i }, { now: [i] }); continue }
          for (const j of taller) {
            const k = range(j + 1, n).find((x) => trees[x] > trees[j])
            if (k !== undefined) {
              yield draw('third', `First ${trees[i]}, second ${trees[j]}, and behind it stands the ${trees[k]}. Three that rise, so the answer is true.`, { i, j, k }, { good: [i, j, k] })
              return true
            }
            yield draw(j === n - 1 ? 'second' : ['second', 'search'], `First ${trees[i]}, second ${trees[j]}: ${j === n - 1 ? 'the path ends here' : `none of ${range(j + 1, n).map((x) => trees[x]).join(', ')} is taller than ${trees[j]}`}.`, { i, j }, { now: [i], pair: [j], bad: range(j + 1, n) })
          }
        }
        yield draw('none', 'Every rising pair has been tried, and none has a third tree. The answer is false.', {})
        return false
      },
      code: {
        python: `
def can_hang(trees):
    n = len(trees)
    for i in range(n):                           #@ first
        for j in range(i + 1, n):
            if trees[j] <= trees[i]:             #@ second
                continue
            for k in range(j + 1, n): #@ search
                if trees[k] > trees[j]: #@ search
                    return True                  #@ third
    return False                                 #@ none
`,
        js: `
function canHang(trees) {
  const n = trees.length;
  for (let i = 0; i < n; i++) {                  //@ first
    for (let j = i + 1; j < n; j++) {
      if (trees[j] <= trees[i]) continue;        //@ second
      for (let k = j + 1; k < n; k++) { //@ search
        if (trees[k] > trees[j]) return true; //@ third search
      }
    }
  }
  return false;                                  //@ none
}
`,
        java: `
class Solution {
  static boolean canHang(int[] trees) {
    int n = trees.length;
    for (int i = 0; i < n; i++) {                //@ first
      for (int j = i + 1; j < n; j++) {
        if (trees[j] <= trees[i]) continue;      //@ second
        for (int k = j + 1; k < n; k++) { //@ search
          if (trees[k] > trees[j]) return true; //@ third search
        }
      }
    }
    return false;                                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canHang(const vector<int>& trees) {
  int n = trees.size();
  for (int i = 0; i < n; i++) {                  //@ first
    for (int j = i + 1; j < n; j++) {
      if (trees[j] <= trees[i]) continue;        //@ second
      for (int k = j + 1; k < n; k++) { //@ search
        if (trees[k] > trees[j]) return true; //@ third search
      }
    }
  }
  return false;                                  //@ none
}
`,
      },
    },
    {
      id: 'stand-at-the-middle-tree',
      name: 'Stand at the middle tree',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk from the right, one from the left. The space is for one number per tree.',
      idea: [
        'Take each tree as the second of the three. Which first tree would be best for it? The lowest one before it. Which third one? The tallest one behind it. If even these two do not fit, no others do.',
        'The tallest tree behind each place is found in one walk from right to left and written down. Then walk from left to right, carry the lowest tree so far, and compare.',
      ],
      right: 'If any three trees rise, look at the middle one of them. The lowest tree before it is no taller than the first of the three, and the tallest behind it no lower than the third. So the comparison at this tree succeeds as well. And when it succeeds, three trees that rise have been found.',
      use: 'When you want to know for every tree whether it can be the middle one, or how many can.',
      views: { trees: { type: 'row', label: 'trees', bars: true }, behind: { type: 'row', label: 'behind: tallest tree further on', index: false } },
      *steps({ trees }) {
        const n = trees.length, behind = Array(n).fill('')
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, trees: { cells: trees, tone }, behind: { cells: behind, tone: look } })
        let tallest = 0
        for (let i = n - 1; i >= 0; i--) {
          behind[i] = tallest
          const say = i === n - 1 ? `From right to left: behind the last tree stands nothing, so write 0.` : `Behind ${trees[i]} the tallest is ${tallest}.`
          tallest = Math.max(tallest, trees[i])
          yield draw('behind', say, { i, tallest }, { now: [i], pair: behind[i] ? [range(i + 1, n).find((k) => trees[k] === behind[i])] : [] }, { good: [i] })
        }
        let lowest = Infinity, from = -1
        for (let i = 0; i < n; i++) {
          const before = lowest < trees[i], after = behind[i] > trees[i]
          if (before && after) {
            yield draw('found', `${trees[i]} in the middle: ${lowest} before it is lower and ${behind[i]} behind it is taller. The answer is true.`, { lowest, tree: trees[i] }, { good: [from, i, range(i + 1, n).find((k) => trees[k] === behind[i])] }, { good: [i] })
            return true
          }
          const why = from < 0 ? 'No tree stands before it, so it cannot be the second.' : before ? `${lowest} before it is lower, but no tree behind it is taller.` : `Even the lowest tree before it, ${lowest}, is not lower.`
          if (trees[i] < lowest) { lowest = trees[i]; from = i }
          yield draw(['middle', 'lowest'], `${trees[i]} in the middle? ${why}`, { lowest, tree: trees[i] }, { now: [i], kept: from === i ? [] : [from] }, { bad: [i] })
        }
        yield draw('none', 'No tree can be the second of three, so there are no three that rise. The answer is false.', { lowest })
        return false
      },
      code: {
        python: `
def can_hang(trees):
    n = len(trees)
    behind, tallest = [0] * n, 0
    for i in range(n - 1, -1, -1):
        behind[i] = tallest                      #@ behind
        tallest = max(tallest, trees[i])         #@ behind
    lowest = trees[0]
    for i, tree in enumerate(trees):
        if lowest < tree < behind[i]:            #@ middle
            return True                          #@ found
        lowest = min(lowest, tree)               #@ lowest
    return False                                 #@ none
`,
        js: `
function canHang(trees) {
  const n = trees.length, behind = new Array(n);
  let tallest = 0;
  for (let i = n - 1; i >= 0; i--) {
    behind[i] = tallest;                         //@ behind
    tallest = Math.max(tallest, trees[i]);       //@ behind
  }
  let lowest = trees[0];
  for (let i = 0; i < n; i++) {
    if (lowest < trees[i] && trees[i] < behind[i]) {   //@ middle
      return true;                               //@ found
    }
    lowest = Math.min(lowest, trees[i]);         //@ lowest
  }
  return false;                                  //@ none
}
`,
        java: `
class Solution {
  static boolean canHang(int[] trees) {
    int n = trees.length, tallest = 0;
    int[] behind = new int[n];
    for (int i = n - 1; i >= 0; i--) {
      behind[i] = tallest;                       //@ behind
      tallest = Math.max(tallest, trees[i]);     //@ behind
    }
    int lowest = trees[0];
    for (int i = 0; i < n; i++) {
      if (lowest < trees[i] && trees[i] < behind[i]) {   //@ middle
        return true;                             //@ found
      }
      lowest = Math.min(lowest, trees[i]);       //@ lowest
    }
    return false;                                //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canHang(const vector<int>& trees) {
  int n = trees.size(), tallest = 0;
  vector<int> behind(n);
  for (int i = n - 1; i >= 0; i--) {
    behind[i] = tallest;                         //@ behind
    tallest = max(tallest, trees[i]);            //@ behind
  }
  int lowest = trees[0];
  for (int i = 0; i < n; i++) {
    if (lowest < trees[i] && trees[i] < behind[i]) {   //@ middle
      return true;                               //@ found
    }
    lowest = min(lowest, trees[i]);              //@ lowest
  }
  return false;                                  //@ none
}
`,
      },
    },
    {
      id: 'remember-two-heights',
      name: 'Remember two heights',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with at most two comparisons for each tree, and it stops as soon as the three are found.',
      idea: [
        'While you walk, remember two things only. `low` is the lowest tree so far, the best beginning. `middle` is the lowest tree so far that has a lower one somewhere before it, the best end of a pair.',
        'A new tree that is taller than `middle` completes the three. Otherwise it may improve one of the two: if it is no taller than `low`, it becomes the new `low`. If it lies between them, it becomes the new `middle`.',
      ],
      right: 'What matters about a rising pair is only the height of its second tree, because the third one has to be taller than that. The lower it is, the better. When `low` moves on to a tree behind `middle`, the old pair is not lost: `middle` still stands for a tree with a lower one before it. So a tree taller than `middle` always completes three, and three that rise are never overlooked.',
      use: 'Always for this question, also while the heights are still coming in. For four or more it becomes a list of ends, the fast way for the longest increasing subsequence.',
      views: { trees: { type: 'row', label: 'trees', bars: true } },
      *steps({ trees }) {
        const n = trees.length
        let low = -1, middle = -1, first = -1
        const draw = (at, say, i) => ({ at, say, vars: { low: low < 0 ? '∞' : trees[low], middle: middle < 0 ? '∞' : trees[middle] }, trees: { cells: trees, at: { low: low < 0 ? null : low, middle: middle < 0 ? null : middle }, tone: { pair: middle < 0 ? [] : [first, middle], kept: low >= 0 && low !== first ? [low] : [], now: i === undefined ? [] : [i] } } })
        yield draw('begin', 'Nothing is known yet. Both heights begin at infinity, so that any tree is lower.')
        for (let i = 0; i < n; i++) {
          const t = trees[i]
          if (low < 0 || t <= trees[low]) {
            const old = low, pair = middle >= 0
            low = i
            yield draw('low', old < 0 ? `${t} is the lowest tree so far: low = ${t}.` : `${t} is ${t === trees[old] ? 'as low as' : 'lower than'} ${trees[old]}, so low = ${t}.${pair ? ` The pair ${trees[first]}, ${trees[middle]} was seen before and still counts, so middle stays ${trees[middle]}.` : ' It is an easier beginning.'}`, i)
          } else if (middle < 0 || t <= trees[middle]) {
            const old = middle
            middle = i
            first = low
            yield draw('middle', `${t} is taller than ${trees[low]}, so these two rise. ${old < 0 ? `The first pair: middle = ${t}.` : t === trees[old] ? `It ends at ${t}, as the pair before did.` : `This pair ends lower than ${trees[old]}, so more trees can follow: middle = ${t}.`}`, i)
          } else {
            yield { ...draw('found', `${t} is taller than middle. ${trees[middle]} has the lower ${trees[first]} before it, so ${trees[first]}, ${trees[middle]}, ${t} rise. The answer is true.`), trees: { cells: trees, at: { low, middle }, tone: { good: [first, middle, i] } } }
            return true
          }
        }
        yield draw('none', `The path ends, and ${middle < 0 ? 'there was not even a pair that rises' : `no tree was taller than the end of an earlier pair`}. The answer is false.`)
        return false
      },
      code: {
        python: `
def can_hang(trees):
    low = middle = float('inf')                  #@ begin
    for tree in trees:
        if tree <= low:
            low = tree                           #@ low
        elif tree <= middle:
            middle = tree                        #@ middle
        else:
            return True                          #@ found
    return False                                 #@ none
`,
        js: `
function canHang(trees) {
  let low = Infinity, middle = Infinity;         //@ begin
  for (const tree of trees) {
    if (tree <= low) {
      low = tree;                                //@ low
    } else if (tree <= middle) {
      middle = tree;                             //@ middle
    } else {
      return true;                               //@ found
    }
  }
  return false;                                  //@ none
}
`,
        java: `
class Solution {
  static boolean canHang(int[] trees) {
    int low = Integer.MAX_VALUE, middle = Integer.MAX_VALUE;   //@ begin
    for (int tree : trees) {
      if (tree <= low) {
        low = tree;                              //@ low
      } else if (tree <= middle) {
        middle = tree;                           //@ middle
      } else {
        return true;                             //@ found
      }
    }
    return false;                                //@ none
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

bool canHang(const vector<int>& trees) {
  int low = INT_MAX, middle = INT_MAX;           //@ begin
  for (int tree : trees) {
    if (tree <= low) {
      low = tree;                                //@ low
    } else if (tree <= middle) {
      middle = tree;                             //@ middle
    } else {
      return true;                               //@ found
    }
  }
  return false;                                  //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with the first tree and takes every taller one',
      js: `
function canHang(trees) {
  let last = trees[0], count = 1;
  for (const tree of trees) if (tree > last) { last = tree; count++; }
  return count >= 3;
}
`,
    },
    {
      name: 'Forgets the pair as soon as a lower tree comes',
      js: `
function canHang(trees) {
  let low = Infinity, middle = Infinity;
  for (const tree of trees) {
    if (tree <= low) { low = tree; middle = Infinity; }
    else if (tree <= middle) middle = tree;
    else return true;
  }
  return false;
}
`,
    },
    {
      name: 'Looks only at three trees side by side',
      js: `
function canHang(trees) {
  for (let i = 2; i < trees.length; i++) if (trees[i - 2] < trees[i - 1] && trees[i - 1] < trees[i]) return true;
  return false;
}
`,
    },
    {
      name: 'Lets a tree of the same height follow',
      js: `
function canHang(trees) {
  let low = Infinity, middle = Infinity;
  for (const tree of trees) {
    if (tree < low) low = tree;
    else if (tree < middle) middle = tree;
    else return true;
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sticking to the first tree', text: 'If the path begins with a tall tree, hardly anything can follow it. A lower tree further on is a better beginning and has to replace it.', wrong: 'Begins with the first tree and takes every taller one', shows: { trees: [9, 1, 5, 6] } },
    { title: 'Throwing the pair away with the old beginning', text: 'After 4 and 6 comes a 1. It is a better beginning for new pairs, but the pair 4, 6 has been seen and only waits for something taller than 6. So `middle` must not be reset.', wrong: 'Forgets the pair as soon as a lower tree comes', shows: { trees: [4, 6, 1, 7] } },
    { title: 'Reading low, middle and the new tree as the three', text: 'At the end `low` may be a tree that stands behind `middle`. The answer is still right, but the three trees are others: the first one is what `low` was when `middle` was set.' },
    { title: 'Allowing equal heights', text: 'With `<` instead of `<=` in the two comparisons an equal tree falls through to the next case and counts as taller.', wrong: 'Lets a tree of the same height follow', shows: { trees: [3, 8, 8] } },
  ],
  questions: [
    { q: 'How do I get the three trees themselves?', a: 'Remember a third thing: each time `middle` is set, also note the `low` of that moment as its partner. When a taller tree comes, the partner, `middle` and the new tree are the three.' },
    { q: 'Why may low be a tree that comes after middle?', a: 'The two numbers answer two separate questions. `low` says where a new pair could begin. `middle` says that a pair has already been found and how low it ends. They need not belong to the same pair.' },
    { q: 'How does it work for four or five trees?', a: 'With one number more for each: the lowest end of a rising three, of a rising four, and so on. These numbers always rise, so for long selections the right place is found by binary search.' },
    { q: 'What if I want to know how many such threes there are?', a: 'Then two numbers are not enough. Count for each tree the lower ones before it and the taller ones behind it, and add up the products. A Fenwick tree does the counting quickly.' },
  ],
  related: ['longest-increasing-subsequence', 'best-day-to-buy-and-sell', 'rising-after-one-removal'],
}
