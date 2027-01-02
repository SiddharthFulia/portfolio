const plus = (xs) => xs.join(' + ')
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const rising = (xs) => [...xs].sort((a, b) => a - b)
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 77,
  title: 'Numbers that add up to a target',
  also: ['combination sum', 'coin combinations', 'ways to make a sum with repeats'],
  level: 'medium',
  tags: ['backtracking', 'recursion', 'sorting'],
  topics: ['stacks'],
  about: 'List all ways to reach a sum with given numbers when each may be used again and order means nothing.',

  task: [
    'A letter needs postage of exactly `target` cents. In your drawer lie stamps of different values. `stamps` names the values, and of each there are as many as you want.',
    'Return all ways to stick on the exact sum, each as a list of stamp values. A value that is used several times stands in the list several times. The order on the letter does not matter, so 5 and 3 is the same way as 3 and 5 and may be listed only once. If the sum cannot be reached, return an empty list.',
  ],
  call: {
    name: 'waysToPay',
    takes: {
      stamps: { type: 'int[]', label: 'Stamp values', min: 2, max: 24, least: 1, upTo: 6, most: 5 },
      target: { type: 'int', label: 'Postage', min: 1, max: 24, most: 10 },
    },
    gives: 'int[][]',
    valid: ({ stamps }) => (new Set(stamps).size < stamps.length ? 'Stamp values: each value may come only once.' : undefined),
  },
  examples: [
    { in: { stamps: [5, 2, 3], target: 8 }, out: [[2, 2, 2, 2], [2, 3, 3], [3, 5]], why: '2 + 2 + 2 + 2, 2 + 3 + 3 and 3 + 5 all make 8. With two stamps of 5 it would already be 10.' },
    { in: { stamps: [3], target: 9 }, out: [[3, 3, 3]], why: 'There is only one value, but you may use it three times.' },
    { in: { stamps: [6, 4], target: 7 }, out: [], why: 'Sums of 4 and 6 are always even, so 7 cannot be reached.' },
  ],
  limits: [
    { is: '1 to 6 stamp values, all different', so: 'With the values 2 to 7 there are 20,662 rows of stamps that make 24, but only 115 different ways.', met: ({ stamps, target }) => stamps.length === 6 && target === 24 },
    { is: 'Each value from 2 to 24, postage from 1 to 24', so: 'No value is 0, so every stamp brings you closer to the target. A row has 12 stamps at most, and the search always ends.' },
  ],
  hints: [
    'Stick on one stamp. What is the task for the rest of the postage? It has the same form, with a smaller number.',
    'Why does 3 and 5 come up twice? Think of a rule for the order of the stamps that allows only one of the two rows.',
    'If the values never fall within a row, each way has exactly one row. So what do you have to tell the next step, apart from the sum that is left?',
  ],
  asks: {
    views: { stamps: { type: 'row', label: 'stamps', index: false }, letter: { type: 'row', label: 'on the letter', index: false }, ways: { type: 'set', label: 'ways' } },
    *steps({ stamps }) {
      const all = ['3 5', '2 2 2 2', '2 3 3']
      const draw = (say, cells, tone, n, last = []) => ({ say, stamps: { cells: stamps }, letter: { cells, tone: { [tone]: range(0, cells.length) } }, ways: { cells: all.slice(0, n), tone: { good: last } } })
      yield draw('A letter costs 8. You have stamps of 5, 2 and 3, as many of each as you like.', [], 'now', 0)
      yield draw('3 and 5 make exactly 8. That is one way.', [3, 5], 'good', 1, ['3 5'])
      yield draw('5 and 3 are the same stamps in another order. That is not a new way.', [5, 3], 'bad', 1)
      yield draw('5 and 2 make only 7, and there is no stamp of 1. The sum has to be exact.', [5, 2], 'bad', 1)
      yield draw('A stamp may be used again: four times 2 is fine.', [2, 2, 2, 2], 'good', 2, ['2 2 2 2'])
      yield draw('2, 3 and 3 is the third way, and there are no others. Return all three.', [2, 3, 3], 'good', 3, all)
    },
  },
  hidden: [
    { name: 'Every stamp is too large', in: { stamps: [5, 7], target: 4 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The smallest postage', in: { stamps: [2], target: 1 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A single stamp is enough', in: { stamps: [9, 4, 5], target: 9 }, breaks: 'Code that lists the same stamps once for each order.', catches: ['Lists the same stamps once for each order', 'Always takes the largest stamp that fits'] },
    { name: 'The largest stamp', in: { stamps: [24, 4, 12], target: 24 }, breaks: 'Code that sorts the values as text and stops too early.', catches: ['Lists the same stamps once for each order', 'Uses each value only once', 'Always takes the largest stamp that fits', 'Sorts the values as text and stops too early'] },
    { name: 'Values with one and two digits', in: { stamps: [12, 5, 3], target: 11 }, breaks: 'Code that uses each value only once.', catches: ['Lists the same stamps once for each order', 'Uses each value only once', 'Always takes the largest stamp that fits', 'Sorts the values as text and stops too early'] },
    { name: 'One value is larger than the postage', in: { stamps: [11, 2, 4], target: 10 }, breaks: 'Code that always takes the largest stamp that fits.', catches: ['Lists the same stamps once for each order', 'Uses each value only once', 'Always takes the largest stamp that fits', 'Sorts the values as text and stops too early'] },
    { name: 'Odd postage, even stamps', in: { stamps: [8, 2, 6, 4], target: 23 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Six values and the largest postage', in: { stamps: [7, 6, 5, 4, 3, 2], target: 24 }, breaks: 'Code that uses each value only once, or that lists the same stamps once for each order.', catches: ['Lists the same stamps once for each order', 'Uses each value only once', 'Always takes the largest stamp that fits'] },
  ],
  same: 'any order inside too',
  random: (r) => ({ stamps: r.shuffle(range(2, r.pick([6, 7, 13]))).slice(0, r.int(1, 4)), target: r.int(r.pick([1, 6]), 10) }),

  approaches: [
    {
      id: 'every-row',
      name: 'Try every row, then drop repeats',
      time: 'O(t · n^(t/m))', space: 'O(t · n^(t/m))',
      cost: 't is the target, n the number of values and m the smallest of them. A row has at most t/m stamps, and at each place there are up to n choices. Putting a full row in order costs a little more.',
      idea: [
        'Stick on any stamp that does not lead past the target, and do the same again for the rest of the sum. When the sum is reached exactly, a row is full. Afterwards take the last stamp off and try the next value.',
        'The same stamps are found in every order. So sort each full row before storing it. Rows with the same stamps then look the same, and a set keeps only one of them.',
      ],
      right: 'At every place each value is tried that still fits, so every row with the right sum is met, whatever its order. Sorting changes only the order of a row and not its stamps. Two rows are the same way exactly when their sorted forms are equal, and the set stores each form once.',
      use: 'For small sums, or when order does count: leave out the sorting, and you have all the rows.',
      views: { letter: { type: 'row', label: 'on the letter' }, found: { type: 'set', label: 'found, each in rising order' } },
      *steps({ stamps, target }) {
        const row = [], found = new Map(), smallest = Math.min(...stamps)
        const draw = (at, say, sum, tone, chips = {}) => ({ at, say, vars: { sum, target }, letter: { cells: row, tone: { [tone]: range(0, row.length) } }, found: { cells: [...found.keys()], tone: chips } })
        yield draw('begin', `The letter is empty, and ${target} ${target === 1 ? 'cent is' : 'cents are'} needed.${smallest > target ? ` Even ${smallest} is more than that.` : ''}`, 0, 'now')
        function* add(sum) {
          if (sum === target) return
          for (const stamp of stamps) {
            const now = sum + stamp
            if (now > target) continue
            row.push(stamp)
            if (now === target) {
              const key = rising(row).join(' '), known = found.has(key)
              found.set(key, rising(row))
              yield draw(['add', 'found'], known ? `${plus(row)} makes ${target}. Sorted, this is ${key}, which is there already. Nothing new.` : `${plus(row)} makes ${target}. Sorted, this is ${key}. Keep it.`, now, known ? 'bad' : 'good', { [known ? 'pair' : 'good']: [key] })
            } else if (now + smallest > target) yield draw(['add', 'too-much'], `${plus(row)} makes ${now}. Every further stamp would lead past ${target}, so take the ${stamp} off again.`, now, 'gone')
            else yield draw('add', `Stick on ${stamp}. ${row.length > 1 ? `${plus(row)} makes ${now}, so` : 'So'} ${target - now} ${target - now === 1 ? 'is' : 'are'} missing.`, now, 'now')
            yield* add(now)
            row.pop()
          }
        }
        yield* add(0)
        yield draw('end', `Every row has been tried. ${found.size === 1 ? 'There is 1 way' : found.size ? `There are ${found.size} ways` : 'There is no way'} to reach ${target}.`, 0, 'now', { good: [...found.keys()] })
        return [...found.values()]
      },
      code: {
        python: `
def ways_to_pay(stamps, target):
    found = set()
    row = []                                    #@ begin

    def add(total):
        if total == target:
            found.add(tuple(sorted(row)))       #@ found
            return
        for stamp in stamps:
            if total + stamp > target:
                continue                        #@ too-much
            row.append(stamp)                   #@ add
            add(total + stamp)
            row.pop()

    add(0)
    return [list(way) for way in found]         #@ end
`,
        js: `
function waysToPay(stamps, target) {
  const found = new Map();
  const row = [];                               //@ begin

  function add(sum) {
    if (sum === target) {
      const way = [...row].sort((a, b) => a - b);   //@ found
      found.set(way.join(), way);               //@ found
      return;
    }
    for (const stamp of stamps) {
      if (sum + stamp > target) continue;       //@ too-much
      row.push(stamp);                          //@ add
      add(sum + stamp);
      row.pop();
    }
  }

  add(0);
  return [...found.values()];                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> waysToPay(int[] stamps, int target) {
    Set<List<Integer>> found = new HashSet<>();
    add(stamps, target, new ArrayList<>(), found);    //@ begin
    return new ArrayList<>(found);                    //@ end
  }

  static void add(int[] stamps, int left, List<Integer> row, Set<List<Integer>> found) {
    if (left == 0) {
      List<Integer> way = new ArrayList<>(row);       //@ found
      Collections.sort(way);
      found.add(way);                                 //@ found
      return;
    }
    for (int stamp : stamps) {
      if (stamp > left) continue;                     //@ too-much
      row.add(stamp);                                 //@ add
      add(stamps, left - stamp, row, found);
      row.remove(row.size() - 1);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

void add(const vector<int>& stamps, int left, vector<int>& row, set<vector<int>>& found) {
  if (left == 0) {
    vector<int> way = row;                            //@ found
    sort(way.begin(), way.end());
    found.insert(way);                                //@ found
    return;
  }
  for (int stamp : stamps) {
    if (stamp > left) continue;                       //@ too-much
    row.push_back(stamp);                             //@ add
    add(stamps, left - stamp, row, found);
    row.pop_back();
  }
}

vector<vector<int>> waysToPay(const vector<int>& stamps, int target) {
  set<vector<int>> found;
  vector<int> row;                                    //@ begin
  add(stamps, target, row, found);
  return vector<vector<int>>(found.begin(), found.end());   //@ end
}
`,
      },
    },
    {
      id: 'never-go-back',
      name: 'Never go back to a smaller stamp',
      time: 'O(n^(t/m))', space: 'O(t/m)',
      cost: 'The bound looks the same, with t, n and m as before, but it is far above what happens. For the values 2 to 7 and the target 24 this way makes 733 calls, the first one 55,682.',
      idea: [
        'Sort the stamps. Stick them on so that the values in a row never fall: after a 3 only a 3 or something larger may follow. So each way can be built in one order only, and nothing has to be sorted out afterwards.',
        'The sorting helps a second time. As soon as one value is larger than what is left, all values behind it are too large as well, and the loop can stop.',
      ],
      right: 'Every way has exactly one form in which its stamps never fall. That form is found, because each of its stamps is at least as large as the one before and never larger than what is left. Other orders of the same stamps are never built. So each way is listed once.',
      use: 'Whenever order means nothing: pass on where the next choice may begin. If each stamp were there only once, you would pass on the place behind it.',
      views: { sorted: { type: 'row', label: 'sorted stamps' }, letter: { type: 'row', label: 'on the letter', index: false }, ways: { type: 'set', label: 'ways' } },
      *steps({ stamps, target }) {
        const sorted = rising(stamps), row = [], ways = [], n = sorted.length
        const draw = (at, say, from, left, tone, chips = []) => ({
          at, say, vars: { from, left },
          sorted: { cells: sorted, at: { from }, tone: { gone: range(0, from), bad: range(from, n).filter((i) => sorted[i] > left && left > 0) } },
          letter: { cells: row, tone: { [tone]: range(0, row.length) } }, ways: { cells: ways.map((w) => w.join(' ')), tone: { good: chips } },
        })
        yield draw(['sort', 'begin'], `Put the values in order: ${spoken(sorted)}. ${target} ${target === 1 ? 'is' : 'are'} left to reach, and every value may come first.`, 0, target, 'now')
        function* add(from, left) {
          for (let i = from; i < n && sorted[i] <= left; i++) {
            const rest = left - sorted[i], next = sorted.slice(i).filter((x) => x <= rest)
            row.push(sorted[i])
            if (!rest) {
              ways.push([...row])
              yield draw(['add', 'found'], `Stick on ${sorted[i]}, and nothing is left. ${plus(row)} makes ${target}: write it down.`, i, 0, 'good', [row.join(' ')])
            } else yield draw(next.length ? 'add' : ['add', 'stop'], `Stick on ${sorted[i]}. Now ${rest} ${rest === 1 ? 'is' : 'are'} left. ${next.length ? `${spoken(next)} may follow.` : `From ${sorted[i]} on every value is larger, so take it off again.`}`, i, rest, next.length ? 'now' : 'gone')
            yield* add(i, rest)
            row.pop()
          }
        }
        yield* add(0, target)
        yield draw('end', `Every value has had its turn as the smallest one. ${ways.length === 1 ? 'There is 1 way' : ways.length ? `There are ${ways.length} ways` : 'There is no way'}.`, 0, target, 'now', ways.map((w) => w.join(' ')))
        return ways
      },
      code: {
        python: `
def ways_to_pay(stamps, target):
    stamps = sorted(stamps)                     #@ sort
    ways = []
    row = []

    def add(start, left):
        if left == 0:
            ways.append(row[:])                 #@ found
            return
        for i in range(start, len(stamps)):
            if stamps[i] > left:
                break                           #@ stop
            row.append(stamps[i])               #@ add
            add(i, left - stamps[i])            #@ add
            row.pop()

    add(0, target)                              #@ begin
    return ways                                 #@ end
`,
        js: `
function waysToPay(stamps, target) {
  const sorted = [...stamps].sort((a, b) => a - b);   //@ sort
  const ways = [], row = [];

  function add(from, left) {
    if (left === 0) {
      ways.push([...row]);                      //@ found
      return;
    }
    for (let i = from; i < sorted.length; i++) {
      if (sorted[i] > left) break;              //@ stop
      row.push(sorted[i]);                      //@ add
      add(i, left - sorted[i]);                 //@ add
      row.pop();
    }
  }

  add(0, target);                               //@ begin
  return ways;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> waysToPay(int[] stamps, int target) {
    int[] sorted = stamps.clone();
    Arrays.sort(sorted);                              //@ sort
    List<List<Integer>> ways = new ArrayList<>();
    add(sorted, 0, target, new ArrayList<>(), ways);  //@ begin
    return ways;                                      //@ end
  }

  static void add(int[] sorted, int from, int left, List<Integer> row,
                  List<List<Integer>> ways) {
    if (left == 0) {
      ways.add(new ArrayList<>(row));                 //@ found
      return;
    }
    for (int i = from; i < sorted.length; i++) {
      if (sorted[i] > left) break;                    //@ stop
      row.add(sorted[i]);                             //@ add
      add(sorted, i, left - sorted[i], row, ways);    //@ add
      row.remove(row.size() - 1);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void add(const vector<int>& sorted, size_t from, int left, vector<int>& row,
         vector<vector<int>>& ways) {
  if (left == 0) {
    ways.push_back(row);                              //@ found
    return;
  }
  for (size_t i = from; i < sorted.size(); i++) {
    if (sorted[i] > left) break;                      //@ stop
    row.push_back(sorted[i]);                         //@ add
    add(sorted, i, left - sorted[i], row, ways);      //@ add
    row.pop_back();
  }
}

vector<vector<int>> waysToPay(vector<int> stamps, int target) {
  sort(stamps.begin(), stamps.end());                 //@ sort
  vector<vector<int>> ways;
  vector<int> row;
  add(stamps, 0, target, row, ways);                  //@ begin
  return ways;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists the same stamps once for each order',
      js: `
function waysToPay(stamps, target) {
  const ways = [], row = [];
  const add = (left) => {
    if (left === 0) { ways.push([...row]); return; }
    for (const stamp of stamps) if (stamp <= left) { row.push(stamp); add(left - stamp); row.pop(); }
  };
  add(target);
  return ways;
}
`,
    },
    {
      name: 'Uses each value only once',
      js: `
function waysToPay(stamps, target) {
  const ways = [], row = [];
  const add = (from, left) => {
    if (left === 0) { ways.push([...row]); return; }
    for (let i = from; i < stamps.length; i++) if (stamps[i] <= left) { row.push(stamps[i]); add(i + 1, left - stamps[i]); row.pop(); }
  };
  add(0, target);
  return ways;
}
`,
    },
    {
      name: 'Always takes the largest stamp that fits',
      js: `
function waysToPay(stamps, target) {
  const row = [];
  for (const stamp of [...stamps].sort((a, b) => b - a)) {
    while (stamp <= target) { row.push(stamp); target -= stamp; }
  }
  return target === 0 ? [row] : [];
}
`,
    },
    {
      name: 'Sorts the values as text and stops too early',
      js: `
function waysToPay(stamps, target) {
  const sorted = [...stamps].sort(), ways = [], row = [];
  const add = (from, left) => {
    if (left === 0) { ways.push([...row]); return; }
    for (let i = from; i < sorted.length && sorted[i] <= left; i++) { row.push(sorted[i]); add(i, left - sorted[i]); row.pop(); }
  };
  add(0, target);
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning at the first value every time', text: 'Then 3 + 5 and 5 + 3 are both found. The call has to know from which place on it may choose, and pass this place on.', wrong: 'Lists the same stamps once for each order', shows: { stamps: [2, 3], target: 5 } },
    { title: 'Going on behind the stamp just used', text: 'With `i + 1` instead of `i` in the call, every value can be used once at most. Here a value may repeat, so the next choice begins at the same place.', wrong: 'Uses each value only once', shows: { stamps: [3], target: 9 } },
    { title: 'Always taking the largest stamp', text: 'That gives one way at most, and sometimes none although there is one: with 5 and 4 it takes the 5 for a postage of 8 and gets stuck at 3 left over.', wrong: 'Always takes the largest stamp that fits', shows: { stamps: [5, 4], target: 8 } },
    { title: 'Stopping early without a proper order', text: '`break` is right only if all values behind are larger. In JavaScript `sort()` without a function compares text and puts 12 before 3, so the loop ends too soon.', wrong: 'Sorts the values as text and stops too early', shows: { stamps: [12, 5, 3], target: 10 } },
  ],
  questions: [
    { q: 'What if I only want to know how many ways there are?', a: 'Then you do not have to list them. Keep a table with the number of ways for each sum from 0 to the target, and add one stamp value after the other. That takes target times n steps, even when there are billions of ways.' },
    { q: 'Why must no stamp have the value 0?', a: 'You could stick on any number of them without getting closer to the target. There would be endlessly many ways, and the search would never stop.' },
    { q: 'What if every stamp is there only once?', a: 'Pass on `i + 1` instead of `i`, so that the next choice begins behind the stamp just used. If two stamps have the same value, skip the second one when the first was not taken, or the same way comes twice.' },
    { q: 'Do I have to sort the values?', a: 'Not for a right answer. Any fixed order works, because the rule is only never to go back. Sorting allows you to leave the loop at the first value that is too large. That saves some looks at values, but the number of calls stays the same.' },
  ],
  related: ['all-selections-of-a-list', 'all-arrangements-of-a-list'],
}
