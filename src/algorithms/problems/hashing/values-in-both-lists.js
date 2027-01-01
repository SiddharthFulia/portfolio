const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length ? xs.join(', ') : 'nothing')

export default {
  rank: 105,
  title: 'Values that are in both lists',
  known: ['set intersection'],
  also: ['intersection of two arrays', 'common elements of two lists'],
  level: 'easy',
  sections: ['arrays'],
  tags: ['hash set', 'sorting', 'two pointers'],
  topics: ['hash-tables', 'sorting'],
  about: 'List every value that occurs in the first list as well as in the second, each of them once.',

  task: [
    'You get two lists of whole numbers `a` and `b`. Find all values that occur in `a` and also in `b`. It does not matter at which places they stand.',
    'Return these values as a list, in any order. Each value is listed once, even if it occurs several times in the two lists. If nothing is in both, the answer is an empty list.',
  ],
  call: {
    name: 'inBoth',
    takes: {
      a: { type: 'int[]', label: 'First list', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 8 },
      b: { type: 'int[]', label: 'Second list', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { a: [5, 8, 2, 8, 11], b: [8, 3, 5, 3] }, out: [5, 8], why: '5 and 8 are in both lists. The 8 is listed once, although the first list has it twice. The 3 is double, but only in the second list.' },
    { in: { a: [4, 9, 1], b: [6, 2] }, out: [], why: 'No value of the first list occurs in the second.' },
    { in: { a: [0, 7], b: [7, 0, 7] }, out: [0, 7], why: 'Both values are in both lists. 0 is a value like any other.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers in each list', so: 'Comparing each number of the one with each of the other would be 10 billion steps.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'So the numbers themselves cannot serve as places in a table.' },
  ],
  hints: [
    'For a number of one list there is one question: is it in the other list? What makes this question quick to answer?',
    'If both lists were in order, two fingers could walk along them side by side. Which finger moves when the numbers differ?',
    'The other way: put one list into a set. How do you make sure that a value found twice is listed only once?',
  ],
  asks: {
    views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' } },
    *steps({ a, b }) {
      const draw = (say, x = {}, y = {}) => ({ say, a: { cells: a, tone: x }, b: { cells: b, tone: y } })
      yield draw('You get two lists of numbers. They need not be equally long.')
      yield draw('5 is in the first list and in the second, at different places. So it belongs to the answer.', { good: [0] }, { good: [2] })
      yield draw('8 is in both as well. The first list has it twice, but it is listed only once.', { good: [1, 3] }, { good: [0] })
      yield draw('3 occurs twice, but both times in the second list. That does not count.', {}, { bad: [1, 3] })
      yield draw('2 and 11 are only in the first list, so they are left out.', { bad: [2, 4] })
      yield draw('The answer is the list 5 and 8. The other way round, 8 and 5, is just as right.', { good: [0, 1, 3] }, { good: [0, 2] })
    },
  },
  cases: [
    { name: 'First list empty', in: { a: [], b: [1, 2] } },
    { name: 'Second list empty', in: { a: [3], b: [] } },
    { name: 'The same list twice', in: { a: [3, 1, 2], b: [3, 1, 2] } },
    { name: 'The same values in reverse', in: { a: [1, 2, 3, 4], b: [4, 3, 2, 1] } },
    { name: 'Only the largest value is shared', in: { a: [1, 9], b: [2, 9, 5] } },
    { name: 'Doubles in both', in: { a: [6, 6, 6], b: [6, 6] } },
    { name: 'One digit and two digits', in: { a: [9, 10, 100], b: [100, 9] } },
    { name: 'Smallest and largest', in: { a: [-1000000000, 5, 1000000000], b: [1000000000, 0, -1000000000] } },
  ],
  large: [1000, 100000],
  same: 'any order',
  random(r, n = r.int(0, 8)) {
    const far = n > 20 ? 2 * n : 6
    return { a: r.ints(n, -far, far), b: r.ints(n > 20 ? n : r.int(0, 8), -far, far) }
  },
  worst: (n) => ({ a: range(0, n).map((i) => (i * 7919) % 1000003), b: range(0, n).map((i) => 2000000 + ((i * 7919) % 1000003)) }),

  approaches: [
    {
      id: 'search-each',
      name: 'Search the second list each time',
      time: 'O(n · m)', space: 'O(k)',
      cost: 'The first list has n numbers, the second m. Each of the n can make a walk through all m. The k values found are kept in a set.',
      idea: [
        'Take the numbers of `a` one by one and look through `b` for each of them. If it is there, it belongs to the answer.',
        'Collect the answer in a set. Then a number that comes twice in `a` still ends up in it only once.',
      ],
      right: 'A value of the answer must stand somewhere in `a`, so its turn comes. The search through `b` then says whether it is there too. Nothing else gets into the set, because each value has been seen in both lists.',
      use: 'Good enough when at least one of the lists is very short.',
      views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' }, found: { type: 'set', label: 'found' } },
      *steps({ a, b }) {
        const found = new Set()
        yield { at: 'begin', say: 'Nothing has been found yet.', a: { cells: a }, b: { cells: b }, found: { cells: found } }
        for (let i = 0; i < a.length; i++) {
          const x = a[i], j = b.indexOf(x), known = found.has(x)
          const top = (tone) => ({ cells: a, at: { x: i }, tone: { gone: range(0, i), ...tone } })
          yield { at: 'search', say: j < 0 ? `Look for ${x} in the second list. All ${b.length} numbers are compared, it is not there.` : `Look for ${x} in the second list. It stands at place ${j}.`, vars: { x }, a: top({ now: [i] }), b: { cells: b, tone: j < 0 ? { bad: range(0, b.length) } : { bad: range(0, j), pair: [j] } }, found: { cells: found } }
          if (j < 0) continue
          found.add(x)
          yield { at: 'keep', say: known ? `${x} is in the set already, so nothing changes.` : `${x} is in both lists. Keep it.`, vars: { x }, a: top({ good: [i] }), b: { cells: b, tone: { good: [j] } }, found: { cells: found, tone: { good: [x] } } }
        }
        yield { at: 'end', say: `The first list is through. In both lists: ${list([...found])}.`, a: { cells: a, tone: { gone: range(0, a.length) } }, b: { cells: b }, found: { cells: found } }
        return [...found]
      },
      code: {
        python: `
def in_both(a, b):
    found = set()          #@ begin
    for x in a:
        if x in b:         #@ search
            found.add(x)   #@ keep
    return list(found)     #@ end
`,
        js: `
function inBoth(a, b) {
  const found = new Set();     //@ begin
  for (const x of a) {
    if (b.includes(x)) {       //@ search
      found.add(x);            //@ keep
    }
  }
  return [...found];           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> inBoth(int[] a, int[] b) {
    Set<Integer> found = new HashSet<>();     //@ begin
    for (int x : a) {
      for (int y : b) {                       //@ search
        if (x == y) {                         //@ search
          found.add(x);                       //@ keep
          break;
        }
      }
    }
    return new ArrayList<>(found);            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> inBoth(const vector<int>& a, const vector<int>& b) {
  unordered_set<int> found;                             //@ begin
  for (int x : a) {
    if (find(b.begin(), b.end(), x) != b.end()) {       //@ search
      found.insert(x);                                  //@ keep
    }
  }
  return vector<int>(found.begin(), found.end());       //@ end
}
`,
      },
    },
    {
      id: 'sort-and-walk',
      name: 'Sort both and walk side by side',
      time: 'O(n log n + m log m)', space: 'O(n + m)',
      cost: 'Both lists are sorted, in copies of their own. The walk after that takes at most n + m steps, because each step moves a finger forward.',
      idea: [
        'Put both lists in order and lay a finger on the first number of each. If the two numbers are equal, the value is in both lists.',
        'If they differ, move the finger that stands on the smaller number. When one list is through, the rest of the other cannot match anything.',
      ],
      right: 'Say 2 stands above and 3 below. Everything that follows below is 3 or more, so the 2 will find no partner there and can be left behind. In this way only numbers without a partner are passed over. Equal numbers stand side by side, so a value that was just listed is easy to recognise.',
      use: 'Best when the lists are sorted already: then it is a single walk without a set. It also works for files that do not fit into memory.',
      views: { a: { type: 'row', label: 'a, sorted' }, b: { type: 'row', label: 'b, sorted' }, found: { type: 'row', label: 'found', index: false } },
      *steps({ a, b }) {
        a = [...a].sort((x, y) => x - y)
        b = [...b].sort((x, y) => x - y)
        const found = []
        let i = 0, j = 0
        const draw = (x, y, z = {}) => ({ a: { cells: a, at: { i }, tone: { gone: range(0, i), ...x } }, b: { cells: b, at: { j }, tone: { gone: range(0, j), ...y } }, found: { cells: found, tone: z } })
        yield { at: 'sort', say: 'Sort both lists. One finger, i or j, stands on the smallest number of each.', vars: { i, j }, ...draw() }
        while (i < a.length && j < b.length) {
          const x = a[i], y = b[j]
          if (x === y) {
            const known = found.at(-1) === x
            if (!known) found.push(x)
            yield { at: 'equal', say: known ? `${x} once more in both. It is the last one in the answer already, so only move on.` : `${x} above and ${x} below. It is in both lists, so keep it and move both fingers.`, vars: { i, j }, ...draw({ good: [i] }, { good: [j] }, { good: [found.length - 1] }) }
            i++
            j++
          } else if (x < y) {
            yield { at: 'first', say: `${x} above is smaller than ${y} below, and below the numbers only grow. So ${x} has no partner, move i.`, vars: { i, j }, ...draw({ bad: [i] }, { now: [j] }) }
            i++
          } else {
            yield { at: 'second', say: `${y} below is smaller than ${x} above. It cannot be equal to anything further on, move j.`, vars: { i, j }, ...draw({ now: [i] }, { bad: [j] }) }
            j++
          }
        }
        yield { at: 'end', say: `${i >= a.length ? (j >= b.length ? 'Both lists are' : 'The first list is') : 'The second list is'} through, so nothing more can match. In both: ${list(found)}.`, vars: { i, j }, ...draw({}, {}, { good: range(0, found.length) }) }
        return found
      },
      code: {
        python: `
def in_both(a, b):
    a, b = sorted(a), sorted(b)              #@ sort
    found = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            if not found or found[-1] != a[i]:
                found.append(a[i])           #@ equal
            i += 1                           #@ equal
            j += 1                           #@ equal
        elif a[i] < b[j]:
            i += 1                           #@ first
        else:
            j += 1                           #@ second
    return found                             #@ end
`,
        js: `
function inBoth(a, b) {
  const first = [...a].sort((x, y) => x - y);      //@ sort
  const second = [...b].sort((x, y) => x - y);     //@ sort
  const found = [];
  let i = 0, j = 0;
  while (i < first.length && j < second.length) {
    if (first[i] === second[j]) {
      if (found[found.length - 1] !== first[i]) {
        found.push(first[i]);                      //@ equal
      }
      i++;                                         //@ equal
      j++;                                         //@ equal
    } else if (first[i] < second[j]) {
      i++;                                         //@ first
    } else {
      j++;                                         //@ second
    }
  }
  return found;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> inBoth(int[] a, int[] b) {
    int[] first = a.clone(), second = b.clone();
    Arrays.sort(first);                            //@ sort
    Arrays.sort(second);                           //@ sort
    List<Integer> found = new ArrayList<>();
    int i = 0, j = 0;
    while (i < first.length && j < second.length) {
      if (first[i] == second[j]) {
        if (found.isEmpty() || found.get(found.size() - 1) != first[i]) {
          found.add(first[i]);                     //@ equal
        }
        i++;                                       //@ equal
        j++;                                       //@ equal
      } else if (first[i] < second[j]) {
        i++;                                       //@ first
      } else {
        j++;                                       //@ second
      }
    }
    return found;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> inBoth(vector<int> a, vector<int> b) {
  sort(a.begin(), a.end());                        //@ sort
  sort(b.begin(), b.end());                        //@ sort
  vector<int> found;
  size_t i = 0, j = 0;
  while (i < a.size() && j < b.size()) {
    if (a[i] == b[j]) {
      if (found.empty() || found.back() != a[i]) {
        found.push_back(a[i]);                     //@ equal
      }
      i++;                                         //@ equal
      j++;                                         //@ equal
    } else if (a[i] < b[j]) {
      i++;                                         //@ first
    } else {
      j++;                                         //@ second
    }
  }
  return found;                                    //@ end
}
`,
      },
    },
    {
      id: 'set-of-the-first',
      name: 'Put the first list into a set',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'n entries go into the set, then there are m lookups, each in one step on average. If one list is much shorter, put that one into the set and save memory.',
      idea: [
        'Searching `b` again and again is slow because a list has to be read to find something in it. A hash set does not: it knows at once whether it holds a number.',
        'So put `a` into a set and walk through `b`. When a number is found in the set, add it to the answer and take it out of the set. A second copy will then find nothing.',
      ],
      right: 'At the start the set holds every value of `a` once. A number of `b` is listed exactly when it is found there, so it is in both lists. Because it is taken out at that moment, the same value can never be listed again, however often `b` repeats it.',
      use: 'The usual choice for lists in no order. If the first list stays the same and many others are compared with it, build its set only once. Then take nothing out of it, but collect each answer in a set.',
      views: { left: { type: 'set', label: 'left: values of a not found yet' }, b: { type: 'row', label: 'b' }, found: { type: 'row', label: 'found', index: false } },
      *steps({ a, b }) {
        const left = new Set(a), found = []
        yield { at: 'set', say: `The first list is ${list(a) === 'nothing' ? 'empty, and so is the set' : `${list(a)}. ${left.size < a.length ? `Put it into a set: ${a.length} numbers, but only ${left.size} different ${left.size === 1 ? 'value' : 'values'}` : 'Put it into a set, where each value can be looked up in one step'}`}.`, left: { cells: left }, b: { cells: b }, found: { cells: found } }
        for (let j = 0; j < b.length; j++) {
          const y = b[j], hit = left.has(y)
          const low = (tone) => ({ cells: b, at: { y: j }, tone: { gone: range(0, j), ...tone } })
          yield { at: 'look', say: hit ? `Is ${y} in the set? Yes, so it is in both lists.` : `Is ${y} in the set? No. ${found.includes(y) ? 'It was listed before and taken out.' : 'The first list does not have it.'}`, vars: { y }, left: { cells: left, tone: { good: hit ? [y] : [] } }, b: low({ [hit ? 'good' : 'bad']: [j] }), found: { cells: found } }
          if (!hit) continue
          left.delete(y)
          found.push(y)
          yield { at: 'take', say: `List ${y} and take it out of the set, so that another ${y} would not be listed again.`, vars: { y }, left: { cells: left }, b: low({ good: [j] }), found: { cells: found, tone: { good: [found.length - 1] } } }
        }
        yield { at: 'end', say: `The second list is through. In both lists: ${list(found)}. What is left in the set was only in the first.`, left: { cells: left }, b: { cells: b, tone: { gone: range(0, b.length) } }, found: { cells: found, tone: { good: range(0, found.length) } } }
        return found
      },
      code: {
        python: `
def in_both(a, b):
    left = set(a)             #@ set
    found = []
    for y in b:
        if y in left:         #@ look
            left.remove(y)    #@ take
            found.append(y)   #@ take
    return found              #@ end
`,
        js: `
function inBoth(a, b) {
  const left = new Set(a);     //@ set
  const found = [];
  for (const y of b) {
    if (left.has(y)) {         //@ look
      left.delete(y);          //@ take
      found.push(y);           //@ take
    }
  }
  return found;                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> inBoth(int[] a, int[] b) {
    Set<Integer> left = new HashSet<>();      //@ set
    for (int x : a) left.add(x);              //@ set
    List<Integer> found = new ArrayList<>();
    for (int y : b) {
      if (left.contains(y)) {                 //@ look
        left.remove(y);                       //@ take
        found.add(y);                         //@ take
      }
    }
    return found;                             //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> inBoth(const vector<int>& a, const vector<int>& b) {
  unordered_set<int> left(a.begin(), a.end());    //@ set
  vector<int> found;
  for (int y : b) {
    if (left.count(y)) {                      //@ look
      left.erase(y);                          //@ take
      found.push_back(y);                     //@ take
    }
  }
  return found;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists a value as often as the first list has it',
      js: `
function inBoth(a, b) {
  const second = new Set(b);
  return a.filter((x) => second.has(x));
}
`,
    },
    {
      name: 'Takes a value that is double in one list only',
      js: `
function inBoth(a, b) {
  const all = [...a, ...b].sort((x, y) => x - y);
  return [...new Set(all.filter((x, i) => i > 0 && x === all[i - 1]))];
}
`,
    },
    {
      name: 'Compares only numbers at the same place',
      js: `
function inBoth(a, b) {
  return [...new Set(a.filter((x, i) => x === b[i]))];
}
`,
    },
    {
      name: 'Moves both fingers when the numbers differ',
      js: `
function inBoth(a, b) {
  const first = [...new Set(a)].sort((x, y) => x - y), second = [...new Set(b)].sort((x, y) => x - y);
  const found = [];
  for (let i = 0, j = 0; i < first.length && j < second.length; i++, j++) {
    if (first[i] === second[j]) found.push(first[i]);
  }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Listing copies', text: 'Picking all numbers of `a` that are in `b` repeats a value when `a` repeats it. Collect the answer in a set, or take a value out of the lookup set as soon as it is found.', wrong: 'Lists a value as often as the first list has it', shows: { a: [4, 4], b: [4] } },
    { title: 'Joining the lists and looking for doubles', text: 'In one joined list you can no longer see where a number came from. A value that is double in one list looks as if it were in both. Remove the copies in each list first, then it works.', wrong: 'Takes a value that is double in one list only', shows: { a: [2, 2], b: [9] } },
    { title: 'Moving both fingers', text: 'When 5 stands above and 3 below, only the 3 is done. The 5 may still meet its partner in the next step. Moving both throws it away.', wrong: 'Moves both fingers when the numbers differ', shows: { a: [5, 6], b: [3, 5] } },
    { title: 'Turning a list into a set inside the loop', text: 'Writing `if x in set(b)` or `new Set(b).has(x)` within the loop builds the whole set again for every number. The answer is right, but it is slower than searching the list.' },
  ],
  questions: [
    { q: 'Which list should go into the set?', a: 'The shorter one. The time stays about the same, because every number of both lists is touched once either way, but the set takes less memory.' },
    { q: 'What if copies should count, so that 8, 8 and 8, 8, 8 give 8, 8?', a: 'Use a map from value to count instead of the set. Count the first list, then let each number of the second one take one away, as long as there is one left.' },
    { q: 'How do I find values that are in only one of the lists?', a: 'With the set method they are there already: what remains in the set at the end was only in `a`. The numbers of `b` that are not in the full set of `a` were only in `b`.' },
    { q: 'What about more than two lists?', a: 'Take the answer for the first two and compare it with the third, and so on. The answer can only get smaller. Begin with the shortest lists, then there is less to carry along.' },
    { q: 'Do languages have this built in?', a: 'Python has `set(a) & set(b)`, Java has `retainAll`, newer versions of JavaScript have `intersection`. Use all three on sets: on a Java list, `retainAll` keeps the copies. C++ has `set_intersection` for sorted lists. Take the copies out of one list first, or a value can be listed twice.' },
  ],
  related: ['does-a-value-occur-twice', 'pair-with-given-sum', 'longest-run-of-consecutive-numbers'],
}
