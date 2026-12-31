const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairs = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`

export default {
  rank: 187,
  title: 'Count pairs with a given difference',
  also: ['k-diff pairs in an array', 'pairs with difference k', 'count pairs k apart'],
  level: 'medium',
  tags: ['hash map', 'hash set', 'two pointers', 'sorting'],
  topics: ['hash-tables', 'sorting'],
  about: 'Count the different pairs of values in a list that lie exactly k apart, also when k is 0.',

  task: [
    'A box is full of wooden boards. For a step you need two boards whose lengths differ by exactly `gap` centimetres.',
    'You get the lengths as a list `boards`. Return how many different pairs of lengths would do. A pair is known by its two lengths: if a length is there several times, or if you name the two the other way round, it is still the same pair.',
    'With `gap` 0 both boards must have the same length, so count the lengths that are in the box at least twice.',
  ],
  call: {
    name: 'pairsApart',
    takes: {
      boards: { type: 'int[]', label: 'Lengths of the boards', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 },
      gap: { type: 'int', label: 'Difference', min: 0, max: 1000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { boards: [14, 9, 11, 3, 6, 9, 16, 11], gap: 5 }, out: 3, why: 'The pairs are 6 and 11, 9 and 14, 11 and 16. The second 9 and the second 11 make no new pairs.' },
    { in: { boards: [7, 2, 7, 5, 7], gap: 0 }, out: 1, why: 'Only the length 7 is there more than once. Three boards of 7 still make a single pair of lengths.' },
    { in: { boards: [10, 3, 8], gap: 4 }, out: 0, why: 'The differences are 7, 2 and 5. None of them is 4.' },
  ],
  limits: [
    { is: '1 to 100,000 boards', so: 'Holding every board against every other one would be about 5 billion comparisons.' },
    { is: 'Lengths from 1 to 1,000,000 and a gap from 0 to 1,000,000' },
  ],
  hints: [
    'Take one length. Which other length would it need as the shorter one of a pair?',
    'So for each length there is only one question: is this one other length in the box? What answers that without searching?',
    'The same pair must not be counted twice. Look only for the longer partner, and ask for each length once. What has to be different when the gap is 0?',
  ],
  asks: {
    views: { boards: { type: 'row', label: 'boards: their lengths', index: false } },
    *steps({ boards, gap }) {
      const draw = (say, tone = {}) => ({ say, vars: { gap }, boards: { cells: boards, tone } })
      yield draw(`Eight boards, and the two for the step have to differ by ${gap}.`)
      yield draw('14 and 9 differ by 5. That is a pair.', { good: [0, 1] })
      yield draw('14 and the other 9 are the same two lengths again. They do not count a second time.', { bad: [0, 5] })
      yield draw('14 and 11 differ by 3. That does not fit.', { bad: [0, 2] })
      yield draw('11 belongs to two pairs, with 6 and with 16. A length may be used in several pairs.', { good: [2], pair: [4, 6] })
      yield draw('Asked for is the number of different pairs of lengths: 3.', { good: [0, 1, 2, 4, 6] })
    },
  },
  cases: [
    { name: 'One board, gap 0', in: { boards: [4], gap: 0 } },
    { name: 'Two boards', in: { boards: [12, 3], gap: 9 } },
    { name: 'All lengths different, gap 0', in: { boards: [3, 1, 2], gap: 0 } },
    { name: 'Two lengths twice, gap 0', in: { boards: [8, 5, 8, 5], gap: 0 } },
    { name: 'A chain of steps', in: { boards: [2, 4, 6, 8, 10], gap: 2 } },
    { name: 'The partner is not the next one in order', in: { boards: [1, 2, 3, 4, 5, 6], gap: 3 } },
    { name: 'Lengths with one, two and three digits', in: { boards: [100, 9, 10, 99], gap: 1 } },
    { name: 'The gap is larger than every length', in: { boards: [5, 6, 7], gap: 1000000 } },
    { name: 'Longest and shortest', in: { boards: [1000000, 1, 1000000, 1], gap: 999999 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const boards = r.ints(n, 1, n > 8 ? Math.min(1000000, 3 * n) : 12)
    return { boards, gap: r.chance(0.3) ? 0 : r.int(1, n > 8 ? 60 : 5) }
  },
  worst: (n) => ({ boards: range(1, n + 1), gap: 1 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair of boards',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n · (n − 1) / 2 pairs of boards are compared. The set of pairs that were found holds fewer than n entries, one for each shorter length.',
      idea: [
        'Hold each board against every board after it. If the lengths differ by `gap`, a pair is found.',
        'To count a pair of lengths only once, write down its shorter length. The longer one is `gap` more, so the shorter one alone says which pair it is. A set keeps each of them once.',
      ],
      right: 'All pairs of boards are compared, so every pair of lengths that is in the box is seen. Two pairs of boards with the same lengths write down the same shorter length, and the set does not take it a second time. So its size is the number of different pairs.',
      use: 'For small boxes, and as a check for the faster ways.',
      views: { boards: { type: 'row', label: 'boards' }, shorter: { type: 'set', label: 'shorter lengths of the pairs found' } },
      *steps({ boards, gap }) {
        const n = boards.length, shorter = new Set()
        yield { at: 'empty', say: `Look for boards that differ by ${gap}. No pair is found yet.`, vars: { gap }, boards: { cells: boards }, shorter: { cells: shorter } }
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const a = boards[i], b = boards[j], off = Math.abs(a - b), low = Math.min(a, b), fits = off === gap, known = shorter.has(low)
            if (fits) shorter.add(low)
            yield { at: fits ? ['compare', 'found'] : 'compare', say: `${a} and ${b} differ by ${off}.${fits ? known ? ` That fits, but this pair is written down already as ${low}.` : ` That fits. Write down the shorter length, ${low}.` : ''}`, vars: { gap, i, j }, boards: { cells: boards, at: { i, j }, tone: { gone: range(0, i), ...(fits ? { good: [i, j] } : { now: [i], pair: [j] }) } }, shorter: { cells: shorter, tone: fits ? { [known ? 'now' : 'good']: [low] } : {} } }
          }
        }
        yield { at: 'end', say: `All boards are compared. ${shorter.size === 1 ? 'One length is' : `${shorter.size || 'No'} lengths are`} written down, so the answer is ${shorter.size}.`, vars: { gap }, boards: { cells: boards }, shorter: { cells: shorter, tone: { good: [...shorter] } } }
        return shorter.size
      },
      code: {
        python: `
def pairs_apart(boards, gap):
    shorter = set()                             #@ empty
    for i in range(len(boards)):
        for j in range(i + 1, len(boards)):
            if abs(boards[i] - boards[j]) == gap:       #@ compare
                shorter.add(min(boards[i], boards[j]))  #@ found
    return len(shorter)                         #@ end
`,
        js: `
function pairsApart(boards, gap) {
  const shorter = new Set();                      //@ empty
  for (let i = 0; i < boards.length; i++) {
    for (let j = i + 1; j < boards.length; j++) {
      const a = boards[i], b = boards[j];
      if (a - b === gap || b - a === gap) {       //@ compare
        shorter.add(a < b ? a : b);               //@ found
      }
    }
  }
  return shorter.size;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int pairsApart(int[] boards, int gap) {
    Set<Integer> shorter = new HashSet<>();           //@ empty
    for (int i = 0; i < boards.length; i++) {
      for (int j = i + 1; j < boards.length; j++) {
        if (Math.abs(boards[i] - boards[j]) == gap) { //@ compare
          shorter.add(Math.min(boards[i], boards[j])); //@ found
        }
      }
    }
    return shorter.size();                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <unordered_set>
#include <vector>
using namespace std;

int pairsApart(const vector<int>& boards, int gap) {
  int n = boards.size();
  unordered_set<int> shorter;                       //@ empty
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (abs(boards[i] - boards[j]) == gap) {      //@ compare
        shorter.insert(min(boards[i], boards[j]));  //@ found
      }
    }
  }
  return shorter.size();                            //@ end
}
`,
      },
    },
    {
      id: 'sort-and-two-ends',
      name: 'Sort, then let two fingers walk',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes most of the time. After it each of the two fingers moves to the right at most n times. The sorted copy needs room for n numbers.',
      idea: [
        'Put the boards in order. One finger, `low`, stands on the shorter board of a pair, the other one, `high`, somewhere to its right.',
        'If the difference is too small, `high` has to go to a longer board. If it is too large, `low` has to. If it fits, count the pair and move `low` on to the next length, past all equal ones.',
        'The fingers must never stand on the same board. That matters with gap 0, where a board would fit to itself.',
      ],
      right: 'If the difference is too small, the board at `low` needs a longer partner, and all boards up to `high` are ruled out for it. If it is too large, the board at `high` is too long for `low`, and every later board is longer still, so `low` has no partner at all. Each move leaves out only what cannot be a pair, and every shorter length is counted at most once.',
      use: 'When the lengths are sorted already, or when there should be no hash map.',
      views: { sorted: { type: 'row', label: 'boards in order' } },
      *steps({ boards, gap }) {
        const sorted = [...boards].sort((a, b) => a - b), n = sorted.length, hits = new Set()
        let low = 0, high = 1, count = 0
        const view = (tone) => ({ cells: sorted, at: { low, high }, tone: { gone: range(0, low).filter((i) => !hits.has(sorted[i])), kept: range(0, low).filter((i) => hits.has(sorted[i])), ...tone } })
        yield { at: 'sort', say: 'Put the boards in order. The first finger stands at place 0, the second one at place 1.', vars: { gap, count }, sorted: { cells: sorted, at: { low, high }, tone: { now: [0] } } }
        while (high < n) {
          const a = sorted[low], b = sorted[high], off = b - a, vars = { gap, low, high, count }
          if (low === high || off < gap) {
            yield { at: 'small', say: low === high ? `Both fingers stand on place ${low}. A board is no partner for itself, so high moves on.` : `${b} − ${a} = ${off}, less than ${gap}. A longer partner is needed, so high moves on.`, vars, sorted: view({ now: [low], pair: high === low ? [] : [high] }) }
            high++
          } else if (off > gap) {
            yield { at: 'large', say: `${b} − ${a} = ${off}, more than ${gap}. All later boards are at least as long, so ${a} has no partner. low moves on.`, vars, sorted: view({ bad: [low], pair: [high] }) }
            low++
          } else {
            count++
            yield { at: 'fits', say: `${b} − ${a} = ${gap}. That is ${count === 1 ? 'the first pair' : `pair number ${count}`}.`, vars: { ...vars, count }, sorted: view({ good: [low, high] }) }
            hits.add(a)
            while (low < n && sorted[low] === a) low++
            high = Math.max(high, Math.min(low, n - 1))
            if (low < n) yield { at: 'skip', say: `low moves on to the next other length, ${sorted[low]}, so that ${a} is not counted twice.`, vars: { gap, low, high, count }, sorted: view({ now: [low], ...(high === low ? {} : { pair: [high] }) }) }
          }
          if (low >= n) break
        }
        yield { at: 'end', say: `${low >= n ? 'No board is left for low' : 'high has left the list, so no larger length is left'}. ${pairs(count)} were counted.`.replace('1 pair were', '1 pair was'), vars: { gap, count }, sorted: { cells: sorted, tone: { kept: range(0, n).filter((i) => hits.has(sorted[i])) } } }
        return count
      },
      code: {
        python: `
def pairs_apart(boards, gap):
    ordered = sorted(boards)                   #@ sort
    low, high, count = 0, 1, 0                 #@ sort
    while high < len(ordered):
        off = ordered[high] - ordered[low]
        if low == high or off < gap:
            high += 1                          #@ small
        elif off > gap:
            low += 1                           #@ large
        else:
            count += 1                         #@ fits
            done = ordered[low]
            while low < len(ordered) and ordered[low] == done:
                low += 1                       #@ skip
            high = max(high, low)
    return count                               #@ end
`,
        js: `
function pairsApart(boards, gap) {
  const sorted = [...boards].sort((a, b) => a - b);    //@ sort
  const n = sorted.length;
  let low = 0, high = 1, count = 0;                    //@ sort
  while (high < n) {
    const off = sorted[high] - sorted[low];
    if (low === high || off < gap) {
      high++;                                          //@ small
    } else if (off > gap) {
      low++;                                           //@ large
    } else {
      count++;                                         //@ fits
      const done = sorted[low];
      while (low < n && sorted[low] === done) low++;   //@ skip
      if (high < low) high = low;
    }
  }
  return count;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int pairsApart(int[] boards, int gap) {
    int[] sorted = boards.clone();
    Arrays.sort(sorted);                                //@ sort
    int n = sorted.length, low = 0, high = 1, count = 0;
    while (high < n) {
      int off = sorted[high] - sorted[low];
      if (low == high || off < gap) {
        high++;                                         //@ small
      } else if (off > gap) {
        low++;                                          //@ large
      } else {
        count++;                                        //@ fits
        int done = sorted[low];
        while (low < n && sorted[low] == done) low++;   //@ skip
        high = Math.max(high, low);
      }
    }
    return count;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int pairsApart(vector<int> boards, int gap) {
  sort(boards.begin(), boards.end());                  //@ sort
  int n = boards.size(), low = 0, high = 1, pairs = 0;
  while (high < n) {
    int off = boards[high] - boards[low];
    if (low == high || off < gap) {
      high++;                                          //@ small
    } else if (off > gap) {
      low++;                                           //@ large
    } else {
      pairs++;                                         //@ fits
      int done = boards[low];
      while (low < n && boards[low] == done) low++;    //@ skip
      high = max(high, low);
    }
  }
  return pairs;                                        //@ end
}
`,
      },
    },
    {
      id: 'count-and-look-up',
      name: 'Count the lengths, then look up partners',
      time: 'O(n)', space: 'O(n)',
      cost: 'Counting takes one step per board, and then each different length asks the map once. The map holds at most n lengths.',
      idea: [
        'First make a map that says how often each length is in the box. The order of the boards and the doubles are gone then: every length stands there once.',
        'Now go through the different lengths. As the shorter one of a pair, a length `x` can have only one partner, `x + gap`. Ask the map for it.',
        'With gap 0 the partner would be the length itself, and that is always in the map. So here the count decides: there must be at least two boards.',
      ],
      right: 'Every pair has exactly one shorter length, and every length is asked once, so each pair is counted at the moment its shorter length comes by, and only then. Looking for `x − gap` as well would find each pair from both sides.',
      use: 'The usual choice: one short loop, no sorting, and the case with gap 0 is easy to see.',
      views: { boards: { type: 'row', label: 'boards', index: false }, amount: { type: 'map', label: 'amount: length → how many boards' } },
      *steps({ boards, gap }) {
        const amount = new Map()
        for (let i = 0; i < boards.length; i++) {
          const x = boards[i]
          amount.set(x, (amount.get(x) ?? 0) + 1)
          yield { at: 'tally', say: `${i ? '' : 'First note which lengths there are, and how often. '}${x} is there ${amount.get(x) === 1 ? 'for the first time' : `${amount.get(x)} times now`}.`, vars: { gap }, boards: { cells: boards, tone: { kept: range(0, i), now: [i] } }, amount: { pairs: amount, tone: { now: [x] } } }
        }
        let count = 0
        const hits = []
        for (const [x, often] of amount) {
          const wanted = x + gap, fits = gap === 0 ? often > 1 : amount.has(wanted)
          if (fits) { count++; hits.push(x) }
          const say = gap === 0
            ? `${x} is there ${often === 1 ? 'once' : `${often} times`}. ${fits ? `Two of them make a pair, that is number ${count}.` : 'A pair needs two.'}`
            : `${x} as the shorter one needs ${x} + ${gap} = ${wanted}. ${fits ? `It is in the map: pair number ${count}.` : 'There is no such board.'}`
          yield { at: gap === 0 ? (fits ? ['twins', 'two'] : 'twins') : fits ? ['partner', 'found'] : 'partner', say, vars: { gap, x, count }, boards: { cells: boards }, amount: { pairs: amount, tone: { kept: hits.filter((y) => y !== x), ...(fits ? { good: [x], ...(gap ? { pair: [wanted] } : {}) } : { now: [x] }) } } }
        }
        yield { at: 'end', say: `Every length was asked once. ${count === 1 ? 'There is 1 pair' : `There are ${count || 'no'} pairs`}.`, vars: { gap, count }, boards: { cells: boards }, amount: { pairs: amount, tone: { kept: hits } } }
        return count
      },
      code: {
        python: `
def pairs_apart(boards, gap):
    amount = {}
    for x in boards:
        amount[x] = amount.get(x, 0) + 1      #@ tally
    count = 0
    for x in amount:
        if gap == 0:
            if amount[x] > 1:                 #@ twins
                count += 1                    #@ two
        elif x + gap in amount:               #@ partner
            count += 1                        #@ found
    return count                              #@ end
`,
        js: `
function pairsApart(boards, gap) {
  const amount = new Map();
  for (const x of boards) {
    amount.set(x, (amount.get(x) ?? 0) + 1);    //@ tally
  }
  let count = 0;
  for (const [x, often] of amount) {
    if (gap === 0) {
      if (often > 1) count++;                   //@ twins two
    } else if (amount.has(x + gap)) {           //@ partner
      count++;                                  //@ found
    }
  }
  return count;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int pairsApart(int[] boards, int gap) {
    Map<Integer, Integer> amount = new HashMap<>();
    for (int x : boards) {
      amount.merge(x, 1, Integer::sum);         //@ tally
    }
    int count = 0;
    for (int x : amount.keySet()) {
      if (gap == 0) {
        if (amount.get(x) > 1) count++;         //@ twins two
      } else if (amount.containsKey(x + gap)) { //@ partner
        count++;                                //@ found
      }
    }
    return count;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int pairsApart(const vector<int>& boards, int gap) {
  unordered_map<int, int> amount;
  for (int x : boards) {
    amount[x]++;                          //@ tally
  }
  int pairs = 0;
  for (const auto& [x, often] : amount) {
    if (gap == 0) {
      if (often > 1) pairs++;             //@ twins two
    } else if (amount.count(x + gap)) {   //@ partner
      pairs++;                            //@ found
    }
  }
  return pairs;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts pairs of boards, not pairs of lengths',
      js: `
function pairsApart(boards, gap) {
  let count = 0;
  for (let i = 0; i < boards.length; i++) {
    for (let j = i + 1; j < boards.length; j++) {
      if (Math.abs(boards[i] - boards[j]) === gap) count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Lets a board be its own partner when the gap is 0',
      js: `
function pairsApart(boards, gap) {
  const lengths = new Set(boards);
  let count = 0;
  for (const x of lengths) if (lengths.has(x + gap)) count++;
  return count;
}
`,
    },
    {
      name: 'Looks for the shorter and for the longer partner',
      js: `
function pairsApart(boards, gap) {
  const amount = new Map();
  for (const x of boards) amount.set(x, (amount.get(x) ?? 0) + 1);
  let count = 0;
  for (const [x, often] of amount) {
    if (gap === 0) { if (often > 1) count++; continue; }
    if (amount.has(x + gap)) count++;
    if (amount.has(x - gap)) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Compares only neighbours in the sorted list',
      js: `
function pairsApart(boards, gap) {
  const sorted = [...boards].sort((a, b) => a - b), shorter = new Set();
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - sorted[i - 1] === gap) shorter.add(sorted[i - 1]);
  }
  return shorter.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the same lengths again', text: 'Two boards of 9 and one of 14 make two pairs of boards, but only one pair of lengths. Work with the different lengths, or write down which pairs are known.', wrong: 'Counts pairs of boards, not pairs of lengths', shows: { boards: [9, 14, 9], gap: 5 } },
    { title: 'Overlooking the gap 0', text: 'With gap 0 a length finds itself in the set, and every length would count. A pair needs two boards, so the number of boards has to be known here.', wrong: 'Lets a board be its own partner when the gap is 0', shows: { boards: [3, 1, 2], gap: 0 } },
    { title: 'Asking in both directions', text: 'Whoever looks for `x + gap` and for `x − gap` finds every pair twice, once from each side. One direction is enough.', wrong: 'Looks for the shorter and for the longer partner', shows: { boards: [12, 3], gap: 9 } },
    { title: 'Looking only at neighbours after sorting', text: 'The partner can stand further away, when other lengths lie in between. With 1, 2, 3, 4 and gap 3 no two neighbours fit, but 1 and 4 do.', wrong: 'Compares only neighbours in the sorted list', shows: { boards: [1, 2, 3, 4], gap: 3 } },
  ],
  questions: [
    { q: 'What if every pair of boards should count?', a: 'Then multiply: a length that is there 3 times and a partner that is there twice make 6 pairs of boards. With gap 0, m equal boards make m · (m − 1) / 2 pairs.' },
    { q: 'Do I need two walks for the map?', a: 'Not necessarily. You can ask for both partners while the boards come in, but then you have to write down which pairs are found. Counting first is easier to get right.' },
    { q: 'Is this the same as looking for a given sum?', a: 'Nearly. For a sum the partner of x is the sum minus x, for a difference it is x plus the gap. With sorted lists the walk differs: for a sum the two fingers start at opposite ends, here they move in the same direction.' },
    { q: 'What if negative numbers are allowed?', a: 'Nothing changes. The difference of two numbers does not care on which side of 0 they lie, and the map takes negative numbers as well.' },
  ],
}
