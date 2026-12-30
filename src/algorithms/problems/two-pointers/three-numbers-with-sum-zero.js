const plus = (...xs) => xs.map((x, i) => (i && x < 0 ? `(${x})` : x)).join(' + ')
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const upTo = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 17,
  title: 'Three numbers with sum zero',
  also: ['three sum', '3sum', '3-sum', 'triplets that sum to zero'],
  level: 'medium',
  tags: ['two pointers', 'sorting', 'hash set'],
  topics: ['arrays', 'sorting', 'hash-tables'],
  about: 'List every different triple of values from a list that adds up to zero, each of them once.',

  task: [
    'You get a list of whole numbers `nums`, in any order and with repeats. Find all groups of three numbers that stand at three different places and add up to 0.',
    'Return the triples as lists of three values. Two triples with the same values count as one, even if they come from other places. The order of the triples does not matter, nor does the order inside a triple. If nothing fits, return an empty list.',
  ],
  call: {
    name: 'zeroTriples',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -100000, max: 100000, least: 3, upTo: 3000, most: 9 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { nums: [2, -4, 1, 2, -3, 3, -4] }, out: [[-4, 1, 3], [-4, 2, 2], [-3, 1, 2]], why: 'Three different triples make 0. The second -4 and the second 2 would only bring some of them again.' },
    { in: { nums: [4, -2, 7, -8, 1] }, out: [[-8, 1, 7]], why: '4 + (-2) + (-2) would be 0 as well, but there is only one -2 in the list. The same goes for 4 + 4 + (-8).' },
    { in: { nums: [0, 0, 0, 0] }, out: [[0, 0, 0]], why: 'Three of the four zeros can be chosen in four ways, and all of them are the same triple.' },
  ],
  limits: [
    { is: '3 to 3,000 numbers', so: 'That makes 4.5 billion triples, but only 4.5 million pairs. The third number must not cost a loop of its own.' },
    { is: 'Each number between -100,000 and 100,000', so: 'The sum of three is at most 300,000 and fits into any type.' },
  ],
  hints: [
    'Hold one number. Which sum do the other two have to make? You have met that smaller question before.',
    'What would be easier if the numbers were in order? Think of the sum, and also of the repeats.',
    'In order, hold the smallest of the three and close in on the other two from both ends. Equal numbers stand side by side, so they can be stepped over.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, found: { type: 'set', label: 'wanted' } },
    *steps({ nums }) {
      const draw = (say, tone = {}, cells = []) => ({ say, nums: { cells: nums, tone }, found: { cells, tone: { good: cells.slice(-1) } } })
      yield draw('You get a list of numbers. Their order means nothing here, and some come twice.')
      yield draw('Take three from different places. 2, -4 and 1 make -1, so they do not count.', { bad: [0, 1, 2] })
      yield draw('-4, 1 and 3 make 0. That is a triple to write down.', { good: [1, 2, 5] }, ['-4, 1, 3'])
      yield draw('With the other -4 you get the same three values. They are listed only once.', { bad: [2, 5, 6] }, ['-4, 1, 3'])
      yield draw('-4, 2 and 2 is fine too: the two 2s stand at different places.', { good: [0, 1, 3] }, ['-4, 1, 3', '-4, 2, 2'])
      yield draw('-3, 1 and 2 is the third and last one. Return all three, in any order.', { good: [0, 2, 4] }, ['-4, 1, 3', '-4, 2, 2', '-3, 1, 2'])
    },
  },
  cases: [
    { name: 'Three numbers that fit', in: { nums: [5, -8, 3] } },
    { name: 'Three numbers that do not fit', in: { nums: [5, -8, 4] } },
    { name: 'All above zero', in: { nums: [3, 1, 2, 9] } },
    { name: 'Two zeros are not enough', in: { nums: [0, 6, 0, -5] } },
    { name: 'Every value several times', in: { nums: [-1, 2, -1, 0, 1, 2, 1, -1, 0] } },
    { name: 'Largest values', in: { nums: [100000, -100000, 50000, 0, 50000, -50000] } },
    { name: 'One number, many partners', in: { nums: [-7, 1, 2, 3, 4, 5, 6] } },
  ],
  large: [300, 3000],
  same: 'any order inside too',
  random: (r, n = r.int(3, 9)) => ({ nums: n > 9 ? r.ints(n, -100000, 100000) : r.ints(n, -r.int(2, 8), r.int(2, 8)) }),
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => 2 * i - n + 1 - (n % 2)) }),

  approaches: [
    {
      id: 'every-triple',
      name: 'Try every triple',
      time: 'O(n³)', space: 'O(n)',
      cost: 'Three loops inside each other look at n · (n − 1) · (n − 2) / 6 triples. Besides the answer, nothing is stored. The answer is counted here with n entries, though it can be longer.',
      idea: ['Choose the first place, a second one behind it and a third one behind that, and add the three numbers.', 'If the sum is 0, put the three values in order and keep them under that spelling. A triple with the same values has the same spelling and is not kept twice.'],
      right: 'Three different places can be put in order in exactly one way, so each choice of three places is met once. Sorting the values makes equal triples look equal, whatever places they came from.',
      use: 'For lists of up to a few hundred numbers, and to check a faster way against.',
      views: { nums: { type: 'row', label: 'nums' }, found: { type: 'set', label: 'found' } },
      *steps({ nums }) {
        const found = new Map()
        const n = nums.length
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            for (let k = j + 1; k < n; k++) {
              const sum = nums[i] + nums[j] + nums[k], text = `${plus(nums[i], nums[j], nums[k])} = ${sum}`
              const triple = inOrder([nums[i], nums[j], nums[k]]), key = triple.join(', ')
              const old = found.has(key), hit = sum === 0
              if (hit) found.set(key, triple)
              yield {
                at: hit ? ['add', 'found'] : 'add',
                say: hit ? (old ? `${text} again, but these three values are already written down.` : `${text}. Write down ${key}.`) : `${text}, which is ${sum < 0 ? 'below' : 'above'} 0.`,
                vars: { i, j, k, sum },
                nums: { cells: nums, at: { i, j, k }, tone: { gone: upTo(i), [hit ? (old ? 'kept' : 'good') : 'bad']: [i, j, k] } },
                found: { cells: [...found.keys()], tone: hit ? { [old ? 'kept' : 'good']: [key] } : {} },
              }
            }
          }
        }
        yield { at: 'end', say: found.size ? `Every triple is tried. Different ones with sum 0: ${found.size}.` : 'Every triple is tried and none makes 0. The answer is an empty list.', vars: {}, nums: { cells: nums }, found: { cells: [...found.keys()], tone: { good: [...found.keys()] } } }
        return [...found.values()]
      },
      code: {
        python: `
def zero_triples(nums):
    found = set()
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if nums[i] + nums[j] + nums[k] == 0:              #@ add
                    triple = sorted((nums[i], nums[j], nums[k]))  #@ found
                    found.add(tuple(triple))                      #@ found
    return [list(triple) for triple in found]                     #@ end
`,
        js: `
function zeroTriples(nums) {
  const found = new Map(), n = nums.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        if (nums[i] + nums[j] + nums[k] === 0) {                 //@ add
          const triple = [nums[i], nums[j], nums[k]];            //@ found
          triple.sort((a, b) => a - b);                          //@ found
          found.set(triple.join(), triple);                      //@ found
        }
      }
    }
  }
  return [...found.values()];                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] zeroTriples(int[] nums) {
    Map<String, int[]> found = new HashMap<>();
    int n = nums.length;
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        for (int k = j + 1; k < n; k++) {
          if (nums[i] + nums[j] + nums[k] == 0) {                //@ add
            int[] triple = {nums[i], nums[j], nums[k]};          //@ found
            Arrays.sort(triple);                                 //@ found
            found.put(Arrays.toString(triple), triple);          //@ found
          }
        }
      }
    }
    return found.values().toArray(new int[0][]);                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

vector<vector<int>> zeroTriples(const vector<int>& nums) {
  set<vector<int>> found;
  int n = nums.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      for (int k = j + 1; k < n; k++) {
        if (nums[i] + nums[j] + nums[k] == 0) {                  //@ add
          vector<int> triple = {nums[i], nums[j], nums[k]};      //@ found
          sort(triple.begin(), triple.end());                    //@ found
          found.insert(triple);                                  //@ found
        }
      }
    }
  }
  return vector<vector<int>>(found.begin(), found.end());        //@ end
}
`,
      },
    },
    {
      id: 'look-up-the-third',
      name: 'Hold one, look up the third',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each held number one walk over the rest, with one lookup per step. The set of passed numbers is emptied for every new held number.',
      idea: ['Hold one number and walk over those behind it. Together with the current one, it leaves exactly one value for the third number: the one that brings the sum to 0.', 'Keep the numbers you have passed on this walk in a set. If the missing value is in it, the triple is complete.'],
      right: 'Take any three places that fit. When the first of them is held, the walk comes to the second and stores it, and later to the third, for which the second is the missing value. A number is stored only after its own lookup, so no place is used twice.',
      use: 'When the list may not be sorted, or when you only want to know whether there is any triple at all.',
      views: { nums: { type: 'row', label: 'nums' }, passed: { type: 'set', label: 'passed on this walk' }, found: { type: 'set', label: 'found' } },
      *steps({ nums }) {
        const found = new Map(), n = nums.length
        for (let i = 0; i < n; i++) {
          const passed = new Set()
          yield { at: 'hold', say: i < n - 1 ? `Hold ${nums[i]}. The other two have to make ${-nums[i]}. The set of passed numbers starts empty.` : `Hold ${nums[i]}. Nothing stands behind it, so no triple begins here.`, vars: { i }, nums: { cells: nums, at: { i }, tone: { gone: upTo(i), now: [i] } }, passed: { cells: passed }, found: { cells: [...found.keys()] } }
          for (let j = i + 1; j < n; j++) {
            const need = -nums[i] - nums[j], hit = passed.has(need)
            const triple = inOrder([nums[i], nums[j], need]), key = triple.join(', '), old = found.has(key)
            if (hit) found.set(key, triple)
            const put = passed.has(nums[j]) ? '' : `, and ${nums[j]} goes into the set`
            yield {
              at: hit ? ['need', 'found', 'store'] : ['need', 'store'],
              say: `${nums[i]} and ${nums[j]} need ${need}. ${hit ? `One was passed: ${old ? `${key} is known already` : `write down ${key}`}` : 'None was passed yet'}${put}.`,
              vars: { i, j, need },
              nums: { cells: nums, at: { i, j }, tone: { gone: upTo(i), now: [i], [hit ? (old ? 'kept' : 'good') : 'pair']: [j] } },
              passed: { cells: passed, tone: hit ? { [old ? 'kept' : 'good']: [need] } : {} },
              found: { cells: [...found.keys()], tone: hit ? { [old ? 'kept' : 'good']: [key] } : {} },
            }
            passed.add(nums[j])
          }
        }
        yield { at: 'end', say: found.size ? `Every number was held once. Triples found: ${found.size}.` : 'Every number was held once, and no third number was ever there. The answer is an empty list.', vars: {}, nums: { cells: nums }, passed: { cells: [] }, found: { cells: [...found.keys()], tone: { good: [...found.keys()] } } }
        return [...found.values()]
      },
      code: {
        python: `
def zero_triples(nums):
    found = set()
    for i, first in enumerate(nums):
        passed = set()                                    #@ hold
        for second in nums[i + 1:]:
            need = -first - second                        #@ need
            if need in passed:                            #@ need
                triple = sorted((first, second, need))    #@ found
                found.add(tuple(triple))                  #@ found
            passed.add(second)                            #@ store
    return [list(triple) for triple in found]             #@ end
`,
        js: `
function zeroTriples(nums) {
  const found = new Map();
  for (let i = 0; i < nums.length; i++) {
    const passed = new Set();                             //@ hold
    for (let j = i + 1; j < nums.length; j++) {
      const need = -nums[i] - nums[j];                    //@ need
      if (passed.has(need)) {                             //@ need
        const triple = [nums[i], nums[j], need];          //@ found
        triple.sort((a, b) => a - b);                     //@ found
        found.set(triple.join(), triple);                 //@ found
      }
      passed.add(nums[j]);                                //@ store
    }
  }
  return [...found.values()];                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] zeroTriples(int[] nums) {
    Map<String, int[]> found = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
      Set<Integer> passed = new HashSet<>();              //@ hold
      for (int j = i + 1; j < nums.length; j++) {
        int need = -nums[i] - nums[j];                    //@ need
        if (passed.contains(need)) {                      //@ need
          int[] triple = {nums[i], nums[j], need};        //@ found
          Arrays.sort(triple);                            //@ found
          found.put(Arrays.toString(triple), triple);     //@ found
        }
        passed.add(nums[j]);                              //@ store
      }
    }
    return found.values().toArray(new int[0][]);          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <unordered_set>
#include <vector>
using namespace std;

vector<vector<int>> zeroTriples(const vector<int>& nums) {
  set<vector<int>> found;
  for (size_t i = 0; i < nums.size(); i++) {
    unordered_set<int> passed;                            //@ hold
    for (size_t j = i + 1; j < nums.size(); j++) {
      int need = -nums[i] - nums[j];                      //@ need
      if (passed.count(need)) {                           //@ need
        vector<int> triple = {nums[i], nums[j], need};    //@ found
        sort(triple.begin(), triple.end());               //@ found
        found.insert(triple);                             //@ found
      }
      passed.insert(nums[j]);                             //@ store
    }
  }
  return vector<vector<int>>(found.begin(), found.end()); //@ end
}
`,
      },
    },
    {
      id: 'sort-and-close-in',
      name: 'Sort, hold one, close in with two',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Sorting takes n log n. After that the two ends need at most n steps together for each held number. The sorted copy is the only extra list.',
      idea: [
        'Sort the numbers. Hold them one after the other as the smallest of the triple. The two partners lie to its right and have to make the opposite of the held number.',
        'Put one finger directly behind the held number and one on the last. If the pair is too small, move the left finger up, if it is too large, move the right one down. If it fits, write the triple down and move both.',
        'Equal numbers now stand side by side. Whoever was held once, or was the left partner once, is stepped over when he comes again.',
      ],
      right: 'If the pair is too small, the left number already has the largest partner that is left, so no other can help it, and it may go. The right number goes for the same reason when the pair is too large. A second equal number has no partners that the first did not have, so stepping over it loses no triple and avoids every double.',
      use: 'The usual choice: no set of triples is needed to get rid of doubles. The same scheme with one more loop finds four numbers.',
      views: { sorted: { type: 'row', label: 'numbers in order' }, found: { type: 'set', label: 'found' } },
      *steps({ nums }) {
        const sorted = inOrder(nums), n = sorted.length, found = []
        const names = () => found.map((t) => t.join(', '))
        const out = (i, lo, hi) => sorted.map((_, x) => x).filter((x) => x < i || (x > i && x < lo) || x > hi)
        yield { at: 'sort', say: 'Put the numbers in order. Now a step to the right makes a sum larger, and equal numbers are neighbours.', vars: {}, sorted: { cells: sorted }, found: { cells: [] } }
        for (let i = 0; i < n - 2; i++) {
          const first = sorted[i]
          if (first > 0) {
            yield { at: 'stop', say: `${first} is above 0, and so is everything to its right. Three such numbers never make 0.`, vars: { i }, sorted: { cells: sorted, at: { i }, tone: { gone: upTo(i), bad: upTo(n).slice(i) } }, found: { cells: names() } }
            break
          }
          if (i && first === sorted[i - 1]) {
            yield { at: 'again', say: `${first} was held just before. It would bring the same triples once more, so go on.`, vars: { i }, sorted: { cells: sorted, at: { i }, tone: { gone: upTo(i), bad: [i] } }, found: { cells: names() } }
            continue
          }
          let lo = i + 1, hi = n - 1
          yield { at: 'hold', say: `Hold ${first} as the smallest. The two ends to its right have to make ${-first}.`, vars: { i, lo, hi }, sorted: { cells: sorted, at: { i, lo, hi }, tone: { gone: upTo(i), now: [i], pair: [lo, hi] } }, found: { cells: names() } }
          while (lo < hi) {
            const sum = first + sorted[lo] + sorted[hi], text = `${plus(first, sorted[lo], sorted[hi])} = ${sum}`
            const draw = (at, say, tone, a = lo, b = hi) => ({ at, say, vars: { i, lo: a, hi: b, sum }, sorted: { cells: sorted, at: { i, lo: a, hi: b }, tone: { gone: out(i, a, b), now: [i], ...tone } }, found: { cells: names(), tone: at === 'found' ? { good: names().slice(-1) } : {} } })
            if (sum < 0) {
              yield draw('small', `${text}, too small. ${sorted[lo]} has the largest partner already, so it is out and lo moves up.`, { bad: [lo], pair: [hi] })
              lo++
            } else if (sum > 0) {
              yield draw('large', `${text}, too large. ${sorted[hi]} has the smallest partner already, so it is out and hi moves down.`, { pair: [lo], bad: [hi] })
              hi--
            } else {
              found.push([first, sorted[lo], sorted[hi]])
              yield draw('found', `${text}. Write the triple down. Both partners are used up, so both ends move.`, { good: [i, lo, hi], now: [] })
              lo++
              hi--
              while (lo < hi && sorted[lo] === sorted[lo - 1]) {
                yield draw('double', `At lo stands another ${sorted[lo]}. It would give the same triple, so step over it.`, { bad: [lo], pair: [hi] })
                lo++
              }
            }
          }
        }
        yield { at: 'end', say: found.length ? `Done. Triples found: ${found.length}, each of them once.` : 'Done. No triple makes 0, so the answer is an empty list.', vars: {}, sorted: { cells: sorted }, found: { cells: names(), tone: { good: names() } } }
        return found
      },
      code: {
        python: `
def zero_triples(nums):
    nums = sorted(nums)                                     #@ sort
    found = []
    for i in range(len(nums) - 2):
        if nums[i] > 0:                                     #@ stop
            break                                           #@ stop
        if i > 0 and nums[i] == nums[i - 1]:                #@ again
            continue                                        #@ again
        lo, hi = i + 1, len(nums) - 1                       #@ hold
        while lo < hi:
            total = nums[i] + nums[lo] + nums[hi]
            if total < 0:
                lo += 1                                     #@ small
            elif total > 0:
                hi -= 1                                     #@ large
            else:
                found.append([nums[i], nums[lo], nums[hi]]) #@ found
                lo += 1                                     #@ found
                hi -= 1                                     #@ found
                while lo < hi and nums[lo] == nums[lo - 1]: #@ double
                    lo += 1                                 #@ double
    return found                                            #@ end
`,
        js: `
function zeroTriples(nums) {
  const sorted = [...nums].sort((a, b) => a - b);             //@ sort
  const found = [];
  for (let i = 0; i < sorted.length - 2; i++) {
    if (sorted[i] > 0) break;                                 //@ stop
    if (i > 0 && sorted[i] === sorted[i - 1]) continue;       //@ again
    let lo = i + 1, hi = sorted.length - 1;                   //@ hold
    while (lo < hi) {
      const sum = sorted[i] + sorted[lo] + sorted[hi];
      if (sum < 0) lo++;                                      //@ small
      else if (sum > 0) hi--;                                 //@ large
      else {
        found.push([sorted[i], sorted[lo], sorted[hi]]);      //@ found
        lo++;                                                 //@ found
        hi--;                                                 //@ found
        while (lo < hi && sorted[lo] === sorted[lo - 1]) lo++; //@ double
      }
    }
  }
  return found;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] zeroTriples(int[] nums) {
    int[] sorted = nums.clone();
    Arrays.sort(sorted);                                       //@ sort
    List<int[]> found = new ArrayList<>();
    for (int i = 0; i < sorted.length - 2; i++) {
      if (sorted[i] > 0) break;                                //@ stop
      if (i > 0 && sorted[i] == sorted[i - 1]) continue;       //@ again
      int lo = i + 1, hi = sorted.length - 1;                  //@ hold
      while (lo < hi) {
        int sum = sorted[i] + sorted[lo] + sorted[hi];
        if (sum < 0) lo++;                                     //@ small
        else if (sum > 0) hi--;                                //@ large
        else {
          found.add(new int[]{sorted[i], sorted[lo], sorted[hi]});  //@ found
          lo++;                                                //@ found
          hi--;                                                //@ found
          while (lo < hi && sorted[lo] == sorted[lo - 1]) lo++;     //@ double
        }
      }
    }
    return found.toArray(new int[0][]);                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> zeroTriples(vector<int> nums) {
  sort(nums.begin(), nums.end());                            //@ sort
  vector<vector<int>> found;
  int n = nums.size();
  for (int i = 0; i < n - 2; i++) {
    if (nums[i] > 0) break;                                  //@ stop
    if (i > 0 && nums[i] == nums[i - 1]) continue;           //@ again
    int lo = i + 1, hi = n - 1;                              //@ hold
    while (lo < hi) {
      int sum = nums[i] + nums[lo] + nums[hi];
      if (sum < 0) lo++;                                     //@ small
      else if (sum > 0) hi--;                                //@ large
      else {
        found.push_back({nums[i], nums[lo], nums[hi]});      //@ found
        lo++;                                                //@ found
        hi--;                                                //@ found
        while (lo < hi && nums[lo] == nums[lo - 1]) lo++;    //@ double
      }
    }
  }
  return found;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes a triple down for each set of places',
      js: `
function zeroTriples(nums) {
  const found = [];
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++)
      for (let k = j + 1; k < nums.length; k++)
        if (nums[i] + nums[j] + nums[k] === 0) found.push([nums[i], nums[j], nums[k]]);
  return found;
}
`,
    },
    {
      name: 'Uses one number twice',
      js: `
function zeroTriples(nums) {
  const all = new Set(nums), found = new Map();
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      const need = -nums[i] - nums[j];
      if (!all.has(need)) continue;
      const triple = [nums[i], nums[j], need].sort((a, b) => a - b);
      found.set(triple.join(), triple);
    }
  }
  return [...found.values()];
}
`,
    },
    {
      name: 'Throws the repeats out first',
      js: `
function zeroTriples(nums) {
  const kinds = [...new Set(nums)], found = [];
  for (let i = 0; i < kinds.length; i++)
    for (let j = i + 1; j < kinds.length; j++)
      for (let k = j + 1; k < kinds.length; k++)
        if (kinds[i] + kinds[j] + kinds[k] === 0) found.push([kinds[i], kinds[j], kinds[k]]);
  return found;
}
`,
    },
    {
      name: 'Stops at the first pair for a held number',
      js: `
function zeroTriples(nums) {
  nums.sort((a, b) => a - b);
  const found = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) continue;
    let lo = i + 1, hi = nums.length - 1;
    while (lo < hi) {
      const sum = nums[i] + nums[lo] + nums[hi];
      if (sum === 0) { found.push([nums[i], nums[lo], nums[hi]]); break; }
      if (sum < 0) lo++; else hi--;
    }
  }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Listing the same triple again', text: 'Two equal numbers at different places lead to equal triples. Either keep the triples in a set, with their values in order, or sort the list and step over equal neighbours.', wrong: 'Writes a triple down for each set of places', shows: { nums: [-3, 1, 2, 2] } },
    { title: 'Taking one number for two', text: 'Whoever looks up the third number in a set of the whole list may find one of the two numbers he already holds. Only numbers that were passed before may be in the set.', wrong: 'Uses one number twice', shows: { nums: [6, -3, 1] } },
    { title: 'Removing repeats before the search', text: 'A value may occur twice inside one triple, and 0 even three times. If each value is kept only once, those triples are lost.', wrong: 'Throws the repeats out first', shows: { nums: [5, 5, -10] } },
    { title: 'Leaving after the first hit', text: 'One held number can have several pairs of partners. After a hit both ends move inwards and the search goes on until they meet.', wrong: 'Stops at the first pair for a held number', shows: { nums: [-6, 1, 5, 2, 4] } },
  ],
  questions: [
    { q: 'Can three numbers with sum zero be found faster than O(n²)?', a: 'Not by much. Methods are known that save small factors, but none that takes a clearly smaller power of n, and many think there is none. For the task as it stands, n² is also needed because the list of answers alone can be that long.' },
    { q: 'Why is it enough to step over equal numbers on the left side?', a: 'After a hit the held number stays. If the left partner has a new value, the right one must have a new value too, or the sum would not be 0. So a new left partner always means a new triple.' },
    { q: 'How does it work for another target than zero?', a: 'Compare the sum with the target instead of 0. Only the early stop has to change: “the held number is above 0” no longer proves anything, so leave that line out.' },
    { q: 'And four numbers?', a: 'Put one more loop around it. It holds the first number, steps over equal ones in the same way, and leaves three numbers to be found. That takes O(n³).' },
  ],
  related: ['pair-sum-in-a-sorted-list', 'pair-with-given-sum', 'two-walls-that-hold-the-most-water'],
}
